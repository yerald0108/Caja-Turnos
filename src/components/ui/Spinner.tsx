import { ActivityIndicator } from 'react-native';
import { useTheme } from '@/theme';

export function Spinner({ size = 'small' }: { size?: 'small' | 'large' }) {
  const { colors } = useTheme();
  return <ActivityIndicator size={size} color={colors.primary} />;
}