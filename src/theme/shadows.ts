import type { ViewStyle } from 'react-native';
import { isDark } from './appearance';

const shadowColor = isDark ? '#000000' : '#1F2D4D';

export const shadows = {
  soft: {
    shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.35 : 0.07,
    shadowRadius: 12,
    elevation: 2,
  },
  floating: {
    shadowColor,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: isDark ? 0.5 : 0.14,
    shadowRadius: 20,
    elevation: 6,
  },
} as const satisfies Record<string, ViewStyle>;