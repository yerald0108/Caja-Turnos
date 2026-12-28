import { ScrollView, StyleSheet } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { ProductCountsSection } from '@/features/product-count/components/ProductCountCard';
import { ShiftSalesSection } from '@/features/sales/components/ShiftSalesSection';
import { ShiftReportSections } from '@/features/summary/components/ShiftReportSections';
import { ShiftSummaryCard } from '@/features/summary/components/ShiftSummaryCard';
import type { ShiftDetail } from '@/services/shift.service';
import { spacing } from '@/theme';
import { CashMovementList } from './CashMovementList';
import { ClosingCountCard } from './ClosingCountCard';
import { ShiftCashCard } from './ShiftCashCard';

type Props = { detail: ShiftDetail };

export function ShiftDetailView({ detail }: Props) {
  const { shift, summary, movements, closingCounts, productCounts } = detail;
  const closed = shift.status === 'closed';

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {closed ? null : <Badge label="Turno en curso" tone="success" />}

      <ShiftCashCard shift={shift} summary={summary} />
      <ShiftSummaryCard summary={summary} />
      <ProductCountsSection counts={productCounts} />
      <ShiftReportSections shiftId={shift.id} />
      <ShiftSalesSection shiftId={shift.id} />
      <CashMovementList movements={movements} />
      {closed ? <ClosingCountCard rows={closingCounts} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xxxl },
});