export type ToastKind = 'success' | 'error' | 'warning' | 'info';

/** Cuánto tiempo se queda un aviso en pantalla. Los errores y advertencias duran más, y los que traen detalle también. */
export function toastDurationMs(kind: ToastKind, hasMessage: boolean): number {
  const base = kind === 'error' || kind === 'warning' ? 5000 : 2800;
  return hasMessage ? base + 1200 : base;
}