import { getDb, runInTransaction } from '@/db/client';
import { AppError } from '@/domain/errors';
import type { TransferEvidenceEntry } from '@/domain/models/evidence';
import { nowMs } from '@/lib/date';
import { newId } from '@/lib/id';
import { listTransferEvidenceOfShift, upsertEvidence } from '@/repositories/evidence.repository';
import { getSaleById } from '@/repositories/sale.repository';
import { getShiftById } from '@/repositories/shift.repository';

/** Guarda (o reemplaza) la foto de evidencia de una venta por transferencia. */
export async function saveTransferEvidence(saleId: string, photoUri: string): Promise<void> {
  await runInTransaction(async (tx) => {
    const sale = await getSaleById(tx, saleId);
    if (!sale) {
      throw new AppError('SALE_NOT_FOUND', 'La venta ya no existe');
    }
    if (sale.paymentMethod !== 'transfer') {
      throw new Error('Solo las ventas por transferencia llevan evidencia');
    }

    const shift = await getShiftById(tx, sale.shiftId);
    if (!shift || shift.status !== 'open') {
      throw new AppError('SHIFT_NOT_OPEN', 'El turno ya está cerrado: no se puede cambiar la evidencia');
    }

    await upsertEvidence(tx, { id: newId(), saleId, photoUri, now: nowMs() });
  });
}

/** Transferencias de un turno con su evidencia, para repasarlas al cerrar. */
export async function loadShiftTransfers(shiftId: string): Promise<TransferEvidenceEntry[]> {
  const db = await getDb();
  return listTransferEvidenceOfShift(db, shiftId);
}