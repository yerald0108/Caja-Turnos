import { useLocalSearchParams, useRouter } from 'expo-router';
import { Package, TriangleAlert } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { ProductForm } from '@/features/products/components/ProductForm';
import { useProductFormData } from '@/features/products/hooks/useProductFormData';

export default function ProductScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const productId = params.id === 'new' ? null : (params.id ?? null);
  const data = useProductFormData(productId);

  if (data.status === 'ready') {
    return (
      <ProductForm
        key={productId ?? 'new'}
        productId={productId}
        initialValues={data.values}
        categories={data.categories}
        stockMilli={data.stockMilli}
        baseUnit={data.baseUnit}
      />
    );
  }

  return (
    <Screen>
      <ScreenHeader title="Producto" onBack={() => router.back()} />
      {data.status === 'loading' ? (
        <View style={styles.center}>
          <Spinner />
        </View>
      ) : data.status === 'not-found' ? (
        <EmptyState
          icon={Package}
          title="Producto no encontrado"
          description="Puede que haya sido archivado."
          actionLabel="Volver"
          onAction={() => router.back()}
        />
      ) : (
        <EmptyState
          icon={TriangleAlert}
          title="No se pudo cargar el producto"
          description={data.message}
          actionLabel="Volver"
          onAction={() => router.back()}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});