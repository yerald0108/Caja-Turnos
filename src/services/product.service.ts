import { getDb, runInTransaction } from '@/db/client';
import { AppError } from '@/domain/errors';
import type { Presentation } from '@/domain/models/presentation';
import type { ProductDraft, ProductWithPresentations } from '@/domain/models/product';
import { nowMs } from '@/lib/date';
import { newId } from '@/lib/id';
import { uniqueCategories } from '@/lib/text';
import {
  deactivatePresentation,
  insertPresentation,
  listActivePresentations,
  listPresentationsOfProduct,
  updatePresentation,
} from '@/repositories/presentation.repository';
import {
  archiveProductRow,
  findActiveProductIdByName,
  getProductById,
  insertCostHistory,
  insertProduct,
  listActiveCategoryNames,
  listActiveProducts,
  updateProductFields,
} from '@/repositories/product.repository';
import { insertStockMovement } from '@/repositories/stock-movement.repository';

function duplicateNameError(name: string): AppError {
  return new AppError('DUPLICATE_PRODUCT_NAME', `Ya existe un producto llamado "${name}"`);
}

export async function loadCatalog(): Promise<ProductWithPresentations[]> {
  const db = await getDb();
  const [products, presentations] = await Promise.all([
    listActiveProducts(db),
    listActivePresentations(db),
  ]);

  const byProduct = new Map<string, Presentation[]>();
  for (const presentation of presentations) {
    const list = byProduct.get(presentation.productId);
    if (list) {
      list.push(presentation);
    } else {
      byProduct.set(presentation.productId, [presentation]);
    }
  }

  return products.map((product) => ({
    ...product,
    presentations: byProduct.get(product.id) ?? [],
  }));
}

export async function loadProductDetail(id: string): Promise<ProductWithPresentations | null> {
  const db = await getDb();
  const product = await getProductById(db, id);
  if (!product) {
    return null;
  }
  const presentations = await listPresentationsOfProduct(db, id);
  return { ...product, presentations };
}

export async function loadCategories(): Promise<string[]> {
  const db = await getDb();
  return uniqueCategories(await listActiveCategoryNames(db));
}

export async function createProduct(draft: ProductDraft): Promise<string> {
  return runInTransaction(async (tx) => {
    if (await findActiveProductIdByName(tx, draft.name, null)) {
      throw duplicateNameError(draft.name);
    }

    const productId = newId();
    const now = nowMs();

    await insertProduct(tx, {
      id: productId,
      name: draft.name,
      category: draft.category,
      baseUnit: draft.baseUnit,
      costPerBaseMilli: draft.costPerBaseMilli,
      minStockMilli: draft.minStockMilli,
      photoUri: draft.photoUri,
      now,
    });

    await insertCostHistory(tx, {
      id: newId(),
      productId,
      costPerBaseMilli: draft.costPerBaseMilli,
      changedAt: now,
    });

    for (const [index, presentation] of draft.presentations.entries()) {
      await insertPresentation(tx, {
        id: newId(),
        productId,
        name: presentation.name,
        baseQuantityMilli: presentation.baseQuantityMilli,
        price: presentation.price,
        sortOrder: index,
        now,
      });
    }

    if (draft.initialStockMilli > 0) {
      await insertStockMovement(tx, {
        id: newId(),
        productId,
        type: 'initial',
        quantityMilli: draft.initialStockMilli,
        costPerBaseMilli: draft.costPerBaseMilli,
        reason: null,
        note: null,
        saleId: null,
        shiftId: null,
        createdAt: now,
      });
    }

    return productId;
  });
}

export async function updateProduct(id: string, draft: ProductDraft): Promise<void> {
  await runInTransaction(async (tx) => {
    const current = await getProductById(tx, id);
    if (!current) {
      throw new AppError('PRODUCT_NOT_FOUND', 'El producto ya no existe');
    }
    if (await findActiveProductIdByName(tx, draft.name, id)) {
      throw duplicateNameError(draft.name);
    }

    const now = nowMs();

    await updateProductFields(tx, {
      id,
      name: draft.name,
      category: draft.category,
      costPerBaseMilli: draft.costPerBaseMilli,
      minStockMilli: draft.minStockMilli,
      photoUri: draft.photoUri,
      now,
    });

    if (draft.costPerBaseMilli !== current.costPerBaseMilli) {
      await insertCostHistory(tx, {
        id: newId(),
        productId: id,
        costPerBaseMilli: draft.costPerBaseMilli,
        changedAt: now,
      });
    }

    const existing = await listPresentationsOfProduct(tx, id);
    const existingIds = new Set(existing.map((presentation) => presentation.id));
    const keptIds = new Set<string>();

    for (const [index, presentation] of draft.presentations.entries()) {
      if (presentation.id !== null && existingIds.has(presentation.id)) {
        keptIds.add(presentation.id);
        await updatePresentation(tx, {
          id: presentation.id,
          name: presentation.name,
          baseQuantityMilli: presentation.baseQuantityMilli,
          price: presentation.price,
          sortOrder: index,
          now,
        });
      } else {
        await insertPresentation(tx, {
          id: newId(),
          productId: id,
          name: presentation.name,
          baseQuantityMilli: presentation.baseQuantityMilli,
          price: presentation.price,
          sortOrder: index,
          now,
        });
      }
    }

    for (const presentation of existing) {
      if (!keptIds.has(presentation.id)) {
        await deactivatePresentation(tx, presentation.id, now);
      }
    }
  });
}

export async function archiveProduct(id: string): Promise<void> {
  const db = await getDb();
  await archiveProductRow(db, id, nowMs());
}