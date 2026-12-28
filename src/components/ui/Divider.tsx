import { StyleSheet, View } from 'react-native';
import { makeStyles } from '@/theme';

const useStyles = makeStyles(({ colors }) => ({
  line: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
}));

export function Divider() {
  const styles = useStyles();
  return <View style={styles.line} />;
}