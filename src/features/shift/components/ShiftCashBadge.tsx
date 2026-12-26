import { Badge } from '@/components/ui/Badge';
import { statusFromDifference } from '@/domain/cash-reconciliation';
import { formatCurrency } from '@/lib/format';

type Props = {
  /** Contado menos esperado, tal como se guardó al cerrar. Null si el turno no está cerrado. */
  difference: number | null;
};

export function ShiftCashBadge({ difference }: Props) {
  if (difference === null) {
    return null;
  }

  const amount = formatCurrency(Math.abs(difference));
  switch (statusFromDifference(difference)) {
    case 'balanced':
      return <Badge label="Caja cuadró" tone="success" />;
    case 'short':
      return <Badge label={`Faltaron ${amount}`} tone="danger" />;
    case 'over':
      return <Badge label={`Sobraron ${amount}`} tone="warning" />;
  }
}