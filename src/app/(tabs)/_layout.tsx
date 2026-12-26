import { Tabs } from 'expo-router';
import {
  ClipboardList,
  Package,
  Settings,
  ShoppingBag,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet } from 'react-native';
import { haptics } from '@/lib/haptics';
import { colors, fonts } from '@/theme';

type TabIconProps = { icon: LucideIcon; focused: boolean };

function TabIcon({ icon: Icon, focused }: TabIconProps) {
  return (
    <Icon
      size={24}
      color={focused ? colors.primary : colors.textMuted}
      strokeWidth={focused ? 2.25 : 1.75}
    />
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenListeners={{ tabPress: () => haptics.tap() }}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12 },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          elevation: 0,
        },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="sell"
        options={{
          title: 'Vender',
          tabBarIcon: ({ focused }) => <TabIcon icon={ShoppingBag} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="inventory"
        options={{
          title: 'Inventario',
          tabBarIcon: ({ focused }) => <TabIcon icon={Package} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="summary"
        options={{
          title: 'Resumen',
          tabBarIcon: ({ focused }) => <TabIcon icon={ClipboardList} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Ajustes',
          tabBarIcon: ({ focused }) => <TabIcon icon={Settings} focused={focused} />,
        }}
      />
    </Tabs>
  );
}