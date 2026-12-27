import type { Tabs } from 'expo-router';
import {
  ChartColumn,
  ClipboardList,
  Package,
  ShoppingBag,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { haptics } from '@/lib/haptics';
import { colors, radius, shadows, spacing } from '@/theme';
import { useKeyboardVisible } from './useKeyboardVisible';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** Pestañas que se muestran en la barra, por el nombre de su archivo en src/app/(tabs). */
const ICONS: Record<string, LucideIcon> = {
  sell: ShoppingBag,
  inventory: Package,
  summary: ClipboardList,
  stats: ChartColumn,
};

const BAR_PADDING = 6;
const PILL_HEIGHT = 56;

export function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const [width, setWidth] = useState(0);
  const [slide] = useState(() => new Animated.Value(0));
  const placed = useRef(false);

  const tabs = state.routes.filter((route) => route.name in ICONS);
  const activeName = state.routes[state.index]?.name;
  const activeIndex = tabs.findIndex((route) => route.name === activeName);
  const itemWidth = width > 0 ? (width - BAR_PADDING * 2) / tabs.length : 0;
  const target = activeIndex >= 0 ? activeIndex * itemWidth : 0;

  useEffect(() => {
    if (itemWidth === 0 || activeIndex < 0) {
      return;
    }
    if (!placed.current) {
      // La primera vez se coloca sin animar.
      slide.setValue(target);
      placed.current = true;
      return;
    }
    Animated.spring(slide, {
      toValue: target,
      useNativeDriver: true,
      speed: 18,
      bounciness: 7,
    }).start();
  }, [slide, target, itemWidth, activeIndex]);

  if (keyboardVisible) {
    return null;
  }

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
      <View style={styles.bar} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {activeIndex >= 0 && itemWidth > 0 ? (
          <Animated.View
            style={[styles.pill, { width: itemWidth, transform: [{ translateX: slide }] }]}
          />
        ) : null}

        {tabs.map((route, position) => {
          const focused = position === activeIndex;
          const Icon = ICONS[route.name] ?? ShoppingBag;
          const title = descriptors[route.key]?.options.title ?? route.name;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={title}
              accessibilityState={{ selected: focused }}
              onPress={() => {
                const event = emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  haptics.tap();
                  navigateToTab(route.key);
                }
              }}
              style={styles.item}
            >
              <Icon
                size={22}
                color={focused ? colors.onPrimary : colors.textMuted}
                strokeWidth={focused ? 2.25 : 1.75}
              />
              <AppText
                numberOfLines={1}
                style={[
                  styles.label,
                  { color: focused ? colors.onPrimary : colors.textMuted },
                ]}
              >
                {title}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    backgroundColor: colors.background,
  },
  bar: {
    flexDirection: 'row',
    padding: BAR_PADDING,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadows.floating,
  },
  pill: {
    position: 'absolute',
    top: BAR_PADDING,
    left: BAR_PADDING,
    height: PILL_HEIGHT,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  item: {
    flex: 1,
    height: PILL_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  label: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
});