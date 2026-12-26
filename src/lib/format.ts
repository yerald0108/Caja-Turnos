const NBSP = '\u00A0';

function groupThousands(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

/** 1250 -> "1 250" */
export function formatMoney(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}${groupThousands(Math.abs(amount))}`;
}

/** 1250 -> "1 250 CUP" */
export function formatCurrency(amount: number, currencyCode = 'CUP'): string {
  return `${formatMoney(amount)}${NBSP}${currencyCode}`;
}

/** 1500 -> "1,5"   24000 -> "24" */
export function formatQuantity(milli: number): string {
  const sign = milli < 0 ? '-' : '';
  const abs = Math.abs(milli);
  const whole = Math.floor(abs / 1000);
  const fraction = String(abs % 1000)
    .padStart(3, '0')
    .replace(/0+$/, '');
  return `${sign}${groupThousands(whole)}${fraction ? `,${fraction}` : ''}`;
}

/** 28.6 -> "28,6%" */
export function formatPercent(value: number): string {
  return `${String(value).replace('.', ',')}%`;
}