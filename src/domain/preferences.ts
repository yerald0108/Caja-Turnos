/** Lee un ajuste de tipo sí/no guardado como texto. Si no existe o está dañado, usa el valor por defecto. */
export function parseFlag(value: string | null, defaultValue: boolean): boolean {
  if (value === '1') {
    return true;
  }
  if (value === '0') {
    return false;
  }
  return defaultValue;
}

export function serializeFlag(value: boolean): string {
  return value ? '1' : '0';
}