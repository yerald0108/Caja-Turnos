import { Tabs } from 'expo-router';
import { FloatingTabBar } from '@/components/navigation/FloatingTabBar';
import { colors } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="sell" options={{ title: 'Vender' }} />
      <Tabs.Screen name="inventory" options={{ title: 'Inventario' }} />
      <Tabs.Screen name="summary" options={{ title: 'Resumen' }} />
      <Tabs.Screen name="stats" options={{ title: 'Estadísticas' }} />
    </Tabs>
  );
}