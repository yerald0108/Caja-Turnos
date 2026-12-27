import { DonutChart } from '@/components/charts/DonutChart';
import { limitEntries, type CategoryTotal } from '@/domain/statistics';
import { formatCurrency, formatMoney } from '@/lib/format';
import { colors } from '@/theme';
import { StatSection } from './StatSection';

const PALETTE = colors.chartPalette;

export function PaymentSplitCard({ cash, transfer }: { cash: number; transfer: number }) {
  return (
    <StatSection title="Efectivo y transferencia" subtitle="Cómo te pagan los clientes">
      <DonutChart
        centerLabel="Total"
        centerValue={formatMoney(cash + transfer)}
        formatValue={formatCurrency}
        segments={[
          { label: 'Efectivo', value: cash, color: PALETTE[0] },
          { label: 'Transferencia', value: transfer, color: PALETTE[1] },
        ]}
      />
    </StatSection>
  );
}

export function CategoryCard({ entries }: { entries: readonly CategoryTotal[] }) {
  const limited = limitEntries(entries, 5);
  const total = limited.reduce((sum, entry) => sum + entry.total, 0);

  return (
    <StatSection title="Ventas por categoría" subtitle="Dinero cobrado de cada categoría">
      <DonutChart
        centerLabel="Total"
        centerValue={formatMoney(total)}
        formatValue={formatCurrency}
        segments={limited.map((entry, position) => ({
          label: entry.name,
          value: entry.total,
          color: PALETTE[position % PALETTE.length] ?? PALETTE[0],
        }))}
      />
    </StatSection>
  );
}