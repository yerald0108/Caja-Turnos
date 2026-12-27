import { ChartColumn, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { DEFAULT_PERIOD_DAYS } from '@/features/statistics/constants';
import { useStatistics } from '@/features/statistics/hooks/useStatistics';
import { CategoryCard, PaymentSplitCard } from '@/features/statistics/components/BreakdownCards';
import { KpiGrid } from '@/features/statistics/components/KpiGrid';
import { PeriodSelector } from '@/features/statistics/components/PeriodSelector';
import { SalesTrendCard } from '@/features/statistics/components/SalesTrendCard';
import { ProductPeaksCard, HourlyCard, WeekdayCard } from '@/features/statistics/components/TimingCards';
import { SlowProductsCard, TopProductsCard } from '@/features/statistics/components/ProductsCards';
import { colors, spacing } from '@/theme';

export default function StatsScreen() {
  const [days, setDays] = useState(DEFAULT_PERIOD_DAYS);
  const { stats, loading, error } = useStatistics(days);

  return (
    <Screen>
      <ScreenHeader eyebrow="Tu negocio" title="Estadísticas" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <PeriodSelector value={days} onChange={setDays} />

        {error ? (
          <View style={styles.message}>
            <EmptyState
              icon={TriangleAlert}
              title="No se pudieron cargar las estadísticas"
              description={error}
            />
          </View>
        ) : stats === null ? (
          <View style={styles.message}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : stats.current.count === 0 ? (
          <View style={styles.message}>
            <EmptyState
              icon={ChartColumn}
              title="Aún no hay ventas en este periodo"
              description="Cuando cobres ventas verás aquí tus productos más vendidos, tus horas pico y tus ganancias."
            />
          </View>
        ) : (
          <View style={[styles.sections, loading && styles.dimmed]}>
            <KpiGrid stats={stats} />
            <SalesTrendCard trend={stats.trend} bucketDays={stats.bucketDays} />
            <PaymentSplitCard cash={stats.payment.cash} transfer={stats.payment.transfer} />
            <CategoryCard entries={stats.categories} />
            <HourlyCard count={stats.hours.count} />
            <WeekdayCard total={stats.weekdays.total} />
            <ProductPeaksCard peaks={stats.productPeaks} />
            <TopProductsCard bySales={stats.topBySales} byProfit={stats.topByProfit} />
            <SlowProductsCard products={stats.withoutSales} />
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl },
  sections: { gap: spacing.lg },
  dimmed: { opacity: 0.5 },
  message: { minHeight: 320, alignItems: 'center', justifyContent: 'center' },
});