import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { useCallback, type ReactNode, type Ref } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { makeStyles, radius, spacing } from '@/theme';

export type AppSheetHandle = BottomSheetModal;

type Props = {
  ref?: Ref<BottomSheetModal>;
  title?: string;
  children: ReactNode;
  /** Con snapPoints la hoja tiene altura fija; sin ellos se ajusta al contenido. */
  snapPoints?: (string | number)[];
  /** Usar true cuando el contenido tiene su propia lista con desplazamiento. */
  scrollable?: boolean;
  /** "push": se abre encima de otra hoja sin esconderla, y al cerrarse se vuelve a ella. */
  stackBehavior?: 'push' | 'switch' | 'replace';
  onDismiss?: () => void;
};

/** Espacio entre el último botón de una hoja y el borde de la pantalla, sin contar la barra del sistema. */
const BOTTOM_GAP = spacing.xxxl + spacing.sm;

const useStyles = makeStyles(({ colors }) => ({
  background: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  handle: { backgroundColor: colors.border, width: 44 },
  content: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm, gap: spacing.lg },
  fill: { flex: 1 },
  title: { marginBottom: spacing.xs },
}));

export function AppSheet({
  ref,
  title,
  children,
  snapPoints,
  scrollable = false,
  stackBehavior,
  onDismiss,
}: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.5}
        pressBehavior="close"
      />
    ),
    [],
  );

  const contentStyle = [
    styles.content,
    snapPoints ? styles.fill : null,
    { paddingBottom: insets.bottom + BOTTOM_GAP },
  ];

  const body = (
    <>
      {title ? (
        <AppText variant="title" style={styles.title}>
          {title}
        </AppText>
      ) : null}
      {children}
    </>
  );

  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={snapPoints}
      enableDynamicSizing={!snapPoints}
      maxDynamicContentSize={height * 0.9}
      enablePanDownToClose
      enableContentPanningGesture={!scrollable}
      stackBehavior={stackBehavior}
      backdropComponent={renderBackdrop}
      backgroundStyle={styles.background}
      handleIndicatorStyle={styles.handle}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      onDismiss={onDismiss}
    >
      {scrollable ? (
        <View style={contentStyle}>{body}</View>
      ) : (
        <BottomSheetView style={contentStyle}>{body}</BottomSheetView>
      )}
    </BottomSheetModal>
  );
}