import type { InventoryAction, StockMovementType, WasteReason } from '@/constants/stock-reasons';
import { getDb, runInTransaction } from '@/db/client';
import { AppError } from '@/domain/errors';
import { withRunningBalance, type BalancedEntry } from '@/domain/inventory';
import type { ProductWithStock } from '@/domain/models/product';
import type { StockMovement } from '@/domain/models/stock-movement';
import { costPerBaseFromPurchase } from '@/domain/units';
import { nowMs } from '@/lib/date';
import { formatQuantity } from '@/lib/format';
import { newId } from '@/lib/id';
import {
  getProductById,
  insertCostHistory,
  updateProductCostRow,
} from '@/repositories/product.repository';
import { getOpenShift } from '@/repositories/shift.repository';
import {
  insertStockMovement,
  listMovementsOfProduct,
} from '@/repositories/stock-movement.repository';

const HISTORY_LIMIT = 200;

export type RegisterMovementInput = {
  productId: string;
  action: InventoryAction;
  /** Cantidad en unidad base, en milésimas. Siempre positiva: la acción indica si entra o sale. */
  baseQuantityMilli: number;
  /** Total pagado en una compra, en CUP enteros. Solo se usa en entradas. */
  totalCost: number | null;
  /** Solo se usa en mermas. */
  reason: WasteReason | null;
  note: string | null;
};

export type ProductHistory = {
  product: ProductWithStock;
  entries: BalancedEntry<StockMovement>[];
};

/** Registra una entrada, salida o merma de inventario como una sola unidad. */
export async function registerStockMovement(input: RegisterMovementInput): Promise<void> {
  if (!Number.isSafeInteger(input.baseQuantityMilli) || input.baseQuantityMilli <= 0) {
    throw new AppError('INVALID_QUANTITY', 'La cantidad debe ser mayor que cero');
  }
  if (
    input.totalCost !== null &&
    (!Number.isSafeInteger(input.totalCost) || input.totalCost <= 0)
  ) {
    throw new RangeError('El costo pagado debe ser un monto entero mayor que cero');
  }

  await runInTransaction(async (tx) => {
    const product = await getProductById(tx, input.productId);
    if (!product || !product.isActive) {
      throw new AppError('PRODUCT_NOT_FOUND', 'El producto ya no existe');
    }

    const shift = await getOpenShift(tx);
    if (input.action === 'waste' && !shift) {
      throw new AppError('SHIFT_NOT_OPEN', 'Abre un turno para registrar una merma');
    }

    const now = nowMs();
    let costPerBaseMilli = product.costPerBaseMilli;
    let type: StockMovementType;
    let quantityMilli: number;

    if (input.action === 'in') {
      quantityMilli = input.baseQuantityMilli;

      if (input.totalCost !== null) {
        type = 'purchase';
        costPerBaseMilli = costPerBaseFromPurchase(input.totalCost, input.baseQuantityMilli);
        if (costPerBaseMilli !== product.costPerBaseMilli) {
          await updateProductCostRow(tx, { id: product.id, costPerBaseMilli, now });
          await insertCostHistory(tx, {
            id: newId(),
            productId: product.id,
            costPerBaseMilli,
            changedAt: now,
          });
        }
      } else {
        type = 'manual_in';
      }
    } else {
      if (product.stockMilli < input.baseQuantityMilli) {
        throw new AppError(
          'INSUFFICIENT_STOCK',
          `No hay suficiente stock de ${product.name}: hay ${formatQuantity(product.stockMilli)} ${product.baseUnit}`,
        );
      }
      quantityMilli = -input.baseQuantityMilli;
      type = input.action === 'waste' ? 'waste' : 'manual_out';
    }

    await insertStockMovement(tx, {
      id: newId(),
      productId: product.id,
      type,
      quantityMilli,
      costPerBaseMilli,
      reason: input.action === 'waste' ? input.reason : null,
      note: input.note,
      saleId: null,
      shiftId: shift?.id ?? null,
      createdAt: now,
    });
  });
}

export async function loadProductHistory(productId: string): Promise<ProductHistory | null> {
  const db = await getDb();
  const product = await getProductById(db, productId);
  if (!product) {
    return null;
  }
  const movements = await listMovementsOfProduct(db, productId, HISTORY_LIMIT);
  return { product, entries: withRunningBalance(movements, product.stockMilli) };
}