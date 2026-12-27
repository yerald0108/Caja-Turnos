import type { PaymentMethod } from '@/constants/payment-methods';
import { getDb, runInTransaction, type DbExecutor } from '@/db/client';
import { calculateChange } from '@/domain/change';
import { AppError } from '@/domain/errors';
import {
  parseHeldSalePayload,
  type DraftLine,
  type HeldSale,
  type HeldSalePayload,
} from '@/domain/models/held-sale';
import type { Sale, SaleItem } from '@/domain/models/sale';
import { findStockShortages, priceCart, type CartLineInput } from '@/domain/sale-totals';
import { nowMs } from '@/lib/date';
import { formatCurrency, formatQuantity } from '@/lib/format';
import { newId } from '@/lib/id';
import {
  deleteHeldSaleRow,
  listHeldSaleRows,
  upsertHeldSale,
} from '@/repositories/held-sale.repository';
import { getPresentationSource } from '@/repositories/presentation.repository';
import { getProductStockMilli } from '@/repositories/product.repository';
import {
  findReplacementSale,
  getSaleById,
  insertSale,
  insertSaleItem,
  listSaleItems,
  listSaleItemsOfShift,
  listSalesOfShift,
  markSaleVoided,
  nextSaleNumber,
} from '@/repositories/sale.repository';
import { getShiftById } from '@/repositories/shift.repository';
import { insertStockMovement } from '@/repositories/stock-movement.repository';
import { SETTING_KEYS } from '@/constants/app';
import { parseStockPolicy } from '@/constants/stock-policy';
import { getSetting } from '@/repositories/settings.repository';
import { getEvidenceUri } from '@/repositories/evidence.repository';


const CORRECTION_REASON = 'Corregida';

export type CompleteSaleInput = {
  shiftId: string;
  paymentMethod: PaymentMethod;
  /** Con cuánto paga el cliente. Solo se usa en efectivo. */
  cashReceived: number | null;
  lines: readonly DraftLine[];
  /** Si la venta venía de una pausada, se elimina en la misma transacción. */
  heldSaleId: string | null;
  /** Si esta venta corrige a otra, la original se anula en la misma transacción. */
  correctingSaleId: string | null;
};

export type CompletedSale = {
  saleId: string;
  number: number;
  total: number;
  /** Vuelto entregado. Null si fue transferencia. */
  change: number | null;
  paymentMethod: PaymentMethod;
  /** Número de la venta que esta corrige, si es una corrección. */
  replacedNumber: number | null;
};

export type SaleListEntry = { sale: Sale; items: SaleItem[] };

export type SaleDetail = {
  sale: Sale;
  items: SaleItem[];
  /** Solo las ventas de un turno abierto se pueden anular o corregir. */
  shiftIsOpen: boolean;
  /** Venta que esta corrige, si es una corrección. */
  replaces: { id: string; number: number } | null;
  /** Venta que corrigió a esta, si fue corregida. */
  replacedBy: { id: string; number: number } | null;
  /** Foto de evidencia de la transferencia, si tiene. */
  evidenceUri: string | null;
};

export type CorrectionDraft = {
  saleId: string;
  number: number;
  lines: DraftLine[];
  /** Unidades base que la venta original ya tenía descontadas, por producto (milésimas). */
  creditByProduct: Record<string, number>;
  /** Productos de la original que ya no están disponibles y no se copiaron. */
  dropped: string[];
};

/**
 * Anula una venta dentro de una transacción: la marca como anulada y devuelve el stock.
 * No borra nada, para que el historial y el resumen siempre cuadren.
 */
async function voidWithinTransaction(
  tx: DbExecutor,
  saleId: string,
  reason: string | null,
): Promise<Sale> {
  const sale = await getSaleById(tx, saleId);
  if (!sale) {
    throw new AppError('SALE_NOT_FOUND', 'La venta ya no existe');
  }
  if (sale.status === 'voided') {
    throw new AppError('SALE_ALREADY_VOIDED', 'Esta venta ya fue anulada o corregida');
  }

  const shift = await getShiftById(tx, sale.shiftId);
  if (!shift || shift.status !== 'open') {
    throw new AppError(
      'SHIFT_NOT_OPEN',
      'Solo se pueden anular o corregir ventas de un turno abierto',
    );
  }

  const now = nowMs();
  await markSaleVoided(tx, { id: saleId, voidedAt: now, reason });

  const items = await listSaleItems(tx, saleId);
  for (const item of items) {
    await insertStockMovement(tx, {
      id: newId(),
      productId: item.productId,
      type: 'sale_void',
      quantityMilli: item.baseQuantityMilli,
      costPerBaseMilli: item.costPerBaseMilli,
      reason,
      note: null,
      saleId,
      shiftId: sale.shiftId,
      createdAt: now,
    });
  }

  return sale;
}

/**
 * Cobra una venta: guarda la venta, sus líneas y las salidas de inventario como una sola unidad.
 * Los precios y costos se leen de la base de datos en este momento, no del carrito.
 */
export async function completeSale(input: CompleteSaleInput): Promise<CompletedSale> {
  if (input.lines.length === 0) {
    throw new AppError('EMPTY_SALE', 'La venta no tiene productos');
  }

  return runInTransaction(async (tx) => {
    const shift = await getShiftById(tx, input.shiftId);
    if (!shift || shift.status !== 'open') {
      throw new AppError('SHIFT_NOT_OPEN', 'El turno ya está cerrado');
    }

    // Si corrige otra venta, se anula primero: así su stock vuelve antes de comprobar el stock.
    let replacedNumber: number | null = null;
    if (input.correctingSaleId) {
      const original = await voidWithinTransaction(tx, input.correctingSaleId, CORRECTION_REASON);
      if (original.shiftId !== input.shiftId) {
        throw new AppError('SHIFT_NOT_OPEN', 'La venta original es de otro turno');
      }
      replacedNumber = original.number;
    }

    const inputs: CartLineInput[] = [];
    const unitByProduct = new Map<string, string>();

    for (const line of input.lines) {
      const source = await getPresentationSource(tx, line.presentationId);
      if (!source || !source.presentationActive || !source.productActive) {
        throw new AppError(
          'ITEM_UNAVAILABLE',
          `${source?.productName ?? 'Un producto'} ya no está disponible`,
        );
      }
      unitByProduct.set(source.productId, source.baseUnit);
      inputs.push({
        productId: source.productId,
        presentationId: source.presentationId,
        productName: source.productName,
        presentationName: source.presentationName,
        quantityMilli: line.quantityMilli,
        unitPrice: source.price,
        presentationBaseMilli: source.baseQuantityMilli,
        costPerBaseMilli: source.costPerBaseMilli,
      });
    }

    const cart = priceCart(inputs);

    if (cart.lines.some((line) => line.quantityMilli <= 0 || line.baseQuantityMilli <= 0)) {
      throw new AppError('INVALID_QUANTITY', 'Hay una cantidad no válida en la venta');
    }

    const stock = new Map<string, number>();
    for (const productId of unitByProduct.keys()) {
      stock.set(productId, await getProductStockMilli(tx, productId));
    }
    
    const stockPolicy = parseStockPolicy(await getSetting(tx, SETTING_KEYS.stockPolicy));
    const shortage = stockPolicy === 'block' ? findStockShortages(cart.lines, stock)[0] : undefined;
    if (shortage) {
      const unit = unitByProduct.get(shortage.productId) ?? '';
      throw new AppError(
        'INSUFFICIENT_STOCK',
        `Stock insuficiente de ${shortage.productName}: quedan ${formatQuantity(shortage.availableMilli)} ${unit} y la venta necesita ${formatQuantity(shortage.requiredMilli)} ${unit}`,
      );
    }

    let cashReceived: number | null = null;
    let change: number | null = null;
    if (input.paymentMethod === 'cash') {
      if (input.cashReceived === null) {
        throw new AppError('INVALID_PAYMENT', 'Indica con cuánto paga el cliente');
      }
      const result = calculateChange(cart.total, input.cashReceived);
      if (!result.ok) {
        throw new AppError(
          'INVALID_PAYMENT',
          `Faltan ${formatCurrency(result.missing)} para completar el pago`,
        );
      }
      cashReceived = input.cashReceived;
      change = result.change;
    }

    const saleId = newId();
    const createdAt = nowMs();
    const number = await nextSaleNumber(tx, input.shiftId);

    const sale: Sale = {
      id: saleId,
      shiftId: input.shiftId,
      number,
      status: 'completed',
      paymentMethod: input.paymentMethod,
      total: cart.total,
      totalCostMilli: cart.totalCostMilli,
      cashReceived,
      changeGiven: change,
      createdAt,
      voidedAt: null,
      voidReason: null,
      replacesSaleId: input.correctingSaleId,
    };
    await insertSale(tx, sale);

    for (const line of cart.lines) {
      const item: SaleItem = {
        id: newId(),
        saleId,
        productId: line.productId,
        presentationId: line.presentationId,
        productName: line.productName,
        presentationName: line.presentationName,
        quantityMilli: line.quantityMilli,
        baseQuantityMilli: line.baseQuantityMilli,
        unitPrice: line.unitPrice,
        costPerBaseMilli: line.costPerBaseMilli,
        lineTotal: line.lineTotal,
        lineCostMilli: line.lineCostMilli,
      };
      await insertSaleItem(tx, item);

      await insertStockMovement(tx, {
        id: newId(),
        productId: line.productId,
        type: 'sale',
        quantityMilli: -line.baseQuantityMilli,
        costPerBaseMilli: line.costPerBaseMilli,
        reason: null,
        note: null,
        saleId,
        shiftId: input.shiftId,
        createdAt,
      });
    }

    if (input.heldSaleId) {
      await deleteHeldSaleRow(tx, input.heldSaleId);
    }

    return {
      saleId,
      number,
      total: cart.total,
      change,
      paymentMethod: input.paymentMethod,
      replacedNumber,
    };
  });
}

/** Anula una venta cobrada. El motivo es opcional. */
export async function voidSale(saleId: string, reason: string | null): Promise<void> {
  const clean = reason?.trim();
  await runInTransaction(async (tx) => {
    await voidWithinTransaction(tx, saleId, clean ? clean : null);
  });
}

export async function loadShiftSales(shiftId: string): Promise<SaleListEntry[]> {
  const db = await getDb();
  const [sales, items] = await Promise.all([
    listSalesOfShift(db, shiftId),
    listSaleItemsOfShift(db, shiftId),
  ]);

  const bySale = new Map<string, SaleItem[]>();
  for (const item of items) {
    const list = bySale.get(item.saleId);
    if (list) {
      list.push(item);
    } else {
      bySale.set(item.saleId, [item]);
    }
  }

  return sales.map((sale) => ({ sale, items: bySale.get(sale.id) ?? [] }));
}

export async function loadSaleDetail(saleId: string): Promise<SaleDetail | null> {
  const db = await getDb();
  const sale = await getSaleById(db, saleId);
  if (!sale) {
    return null;
  }

  const [items, shift, replaced, replacement, evidenceUri] = await Promise.all([
    listSaleItems(db, saleId),
    getShiftById(db, sale.shiftId),
    sale.replacesSaleId ? getSaleById(db, sale.replacesSaleId) : Promise.resolve(null),
    findReplacementSale(db, saleId),
    getEvidenceUri(db, saleId),
  ]);

  return {
    sale,
    items,
    shiftIsOpen: shift?.status === 'open',
    replaces: replaced ? { id: replaced.id, number: replaced.number } : null,
    replacedBy: replacement,
    evidenceUri,
  };
}

/** Prepara las líneas para corregir una venta. No modifica nada: la original se anula al cobrar. */
export async function prepareCorrection(saleId: string): Promise<CorrectionDraft> {
  const db = await getDb();
  const sale = await getSaleById(db, saleId);
  if (!sale) {
    throw new AppError('SALE_NOT_FOUND', 'La venta ya no existe');
  }
  if (sale.status === 'voided') {
    throw new AppError('SALE_ALREADY_VOIDED', 'Esta venta ya fue anulada o corregida');
  }
  const shift = await getShiftById(db, sale.shiftId);
  if (!shift || shift.status !== 'open') {
    throw new AppError(
      'SHIFT_NOT_OPEN',
      'Solo se pueden anular o corregir ventas de un turno abierto',
    );
  }

  const items = await listSaleItems(db, saleId);
  const lines: DraftLine[] = [];
  const dropped: string[] = [];
  const creditByProduct: Record<string, number> = {};

  for (const item of items) {
    creditByProduct[item.productId] =
      (creditByProduct[item.productId] ?? 0) + item.baseQuantityMilli;

    const source = await getPresentationSource(db, item.presentationId);
    if (!source || !source.presentationActive || !source.productActive) {
      dropped.push(`${item.productName} (${item.presentationName})`);
    } else {
      lines.push({ presentationId: item.presentationId, quantityMilli: item.quantityMilli });
    }
  }

  return { saleId, number: sale.number, lines, creditByProduct, dropped };
}

export async function loadHeldSales(): Promise<HeldSale[]> {
  const db = await getDb();
  const rows = await listHeldSaleRows(db);
  const sales: HeldSale[] = [];
  for (const row of rows) {
    const payload = parseHeldSalePayload(row.payload);
    if (payload) {
      sales.push({ ...payload, id: row.id, createdAt: row.created_at, updatedAt: row.updated_at });
    }
  }
  return sales;
}

export async function saveHeldSale(id: string, payload: HeldSalePayload): Promise<void> {
  const db = await getDb();
  await upsertHeldSale(db, { id, payload: JSON.stringify(payload), now: nowMs() });
}

export async function deleteHeldSale(id: string): Promise<void> {
  const db = await getDb();
  await deleteHeldSaleRow(db, id);
}