import { TriangleAlert } from 'lucide-react-native';
import { View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { makeStyles, radius, spacing, useTheme } from '@/theme';

const useStyles = makeStyles(({ colors }) => ({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xxxl,
    backgroundColor: colors.background,
  },
  iconWrap: {
    width: 76,
    height: 76,
    borderRadius: radius.pill,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  center: { textAlign: 'center' },
}));

export function BootErrorScreen({ error }: { error: Error }) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <View style={styles.container}>
      <View style={styles.iconWrap}>
        <TriangleAlert size={32} color={colors.danger} strokeWidth={1.75} />
      </View>
      <AppText variant="title" style={styles.center}>
        No se pudo abrir la base de datos
      </AppText>
      <AppText tone="secondary" style={styles.center}>
        Cierra la aplicación por completo y vuelve a abrirla. Si el problema continúa,
        no borres los datos de la app: haz una captura de este mensaje.
      </AppText>
      <AppText variant="caption" tone="muted" style={styles.center}>
        {error.message}
      </AppText>
    </View>
  );
}