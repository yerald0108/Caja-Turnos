import { Badge } from '@/components/ui/Badge';
import type { CountStatus } from '@/domain/product-count';
import { formatQuantity } from '@/lib/format';

type Props = {
  status: CountStatus;
  /** Contado menos esperado, en milésimas. */
  differenceMilli: number;
  unit: string;
};

export function CountStatusBadge({ status, differenceMilli, unit }: Props) {
  const amount = `${formatQuantity(Math.abs(differenceMilli))} ${unit}`;

  switch (status) {
    case 'exact':
      return <Badge label="Cuadra" tone="success" />;
    case 'short':
      return <Badge label={`Faltan ${amount}`} tone="danger" />;
    case 'over':
      return <Badge label={`Sobran ${amount}`} tone="warning" />;
    case 'uncounted':
      return <Badge label="Sin contar" />;
  }
}