import { DonutChart } from '@/components/charts/DonutChart';
import { limitEntries, type CategoryTotal } from '@/domain/statistics';
import { formatCurrency, formatMoney } from '@/lib/format';
import { useTheme } from '@/theme';
import { StatSection } from './StatSection';

export function PaymentSplitCard({ cash, transfer }: { cash: number; transfer: number }) {
  const { colors } = useTheme();
  const palette = colors.chartPalette;

  return (
    <StatSection title="Efectivo y transferencia" subtitle="Cómo te pagan los clientes">
      <DonutChart
        centerLabel="Total"
        centerValue={formatMoney(cash + transfer)}
        formatValue={formatCurrency}
        segments={[
          { label: 'Efectivo', value: cash, color: palette[0] ?? colors.primary },
          { label: 'Transferencia', value: transfer, color: palette[1] ?? colors.accent },
        ]}
      />
    </StatSection>
  );
}

export function CategoryCard({ entries }: { entries: readonly CategoryTotal[] }) {
  const { colors } = useTheme();
  const palette = colors.chartPalette;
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
          color: palette[position % palette.length] ?? colors.primary,
        }))}
      />
    </StatSection>
  );
}