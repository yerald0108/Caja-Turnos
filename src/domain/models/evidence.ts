/** Una transferencia del turno con su foto de evidencia, si la tiene. */
export type TransferEvidenceEntry = {
  saleId: string;
  /** Número visible de la venta dentro del turno. */
  number: number;
  createdAt: number;
  total: number;
  photoUri: string | null;
};