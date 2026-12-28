import { getDb, type DbExecutor } from '@/db/client';
import { AppError } from '@/domain/errors';
import type {
  ProductCountKind,
  ProductCountLine,
  ShiftProductCounts,
} from '@/domain/models/product-count';
import { includeInCount, type CountCandidate } from '@/domain/product-count';
import { nowMs } from '@/lib/date';
import { newId } from '@/lib/id';
import {
  insertProductCount,
  listCountCandidates,
  listProductCounts,
} from '@/repositories/product-count.repository';
import { getShiftById } from '@/repositories/shift.repository';

/**
 * Productos que se pueden contar ahora. Con `shiftId` se calcula lo vendido y lo movido desde que
 * abrió ese turno (conteo de cierre). Con null es un conteo previo a abrir el turno.
 */
export async function loadCountCandidates(shiftId: string | null): Promise<CountCandidate[]> {
  const db = await getDb();

  let since = Number.MAX_SAFE_INTEGER;
  if (shiftId !== null) {
    const shift = await getShiftById(db, shiftId);
    if (!shift) {
      throw new AppError('SHIFT_NOT_OPEN', 'El turno ya no existe');
    }
    since = shift.openedAt;
  }

  const candidates = await listCountCandidates(db, since);
  return candidates.filter(includeInCount);
}

export async function loadShiftProductCounts(shiftId: string): Promise<ShiftProductCounts> {
  const db = await getDb();
  const counts = await listProductCounts(db, shiftId);
  return {
    opening: counts.find((count) => count.kind === 'opening') ?? null,
    closing: counts.find((count) => count.kind === 'closing') ?? null,
  };
}

/** Guarda un conteo de productos como parte de la transacción que abre o cierra el turno. */
export async function persistProductCount(
  tx: DbExecutor,
  shiftId: string,
  kind: ProductCountKind,
  lines: readonly ProductCountLine[],
): Promise<void> {
  if (lines.length === 0) {
    return;
  }
  for (const line of lines) {
    const counted = line.countedMilli;
    if (counted !== null && (!Number.isSafeInteger(counted) || counted < 0)) {
      throw new RangeError(`La cantidad contada de ${line.productName} no es válida`);
    }
  }
  await insertProductCount(tx, { id: newId(), shiftId, kind, createdAt: nowMs(), lines });
}