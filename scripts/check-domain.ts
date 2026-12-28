import { BILL_DENOMINATIONS, BILL_DENOMINATIONS_DESC } from '../src/constants/denominations';
import { calculateChange, suggestCashAmounts } from '../src/domain/change';
import { parseHeldSalePayload } from '../src/domain/models/held-sale';
import { formatDayLabel, formatElapsed } from '../src/lib/date';
import { adjustCount, emptyCounts, fromCountRows, setCount, toCountRows, totalOfCounts } from '../src/domain/cash-count';
import { expectedCash, reconcile, statusFromDifference } from '../src/domain/cash-reconciliation';
import { isMoneyInput, milliToMoney, parseMoneyInput } from '../src/domain/money';
import { isBelowCost, lineTotal, presentationProfitMilli } from '../src/domain/pricing';
import { marginPercent } from '../src/domain/profit';
import { parseQuantityInput, quantityToInput } from '../src/domain/quantity';
import { findStockShortages, priceCart, type CartLineInput } from '../src/domain/sale-totals';
import { buildShiftSummary } from '../src/domain/shift-summary';
import { costPerBaseFromPurchase, stockInPresentation, toBaseQuantity } from '../src/domain/units';
import { formatCurrency, formatMoney, formatPercent, formatQuantity } from '../src/lib/format';
import { normalizeText, uniqueCategories } from '../src/lib/text';
import { stockLevel, withRunningBalance } from '../src/domain/inventory';
import { compareMetric, compareShifts } from '../src/domain/shift-comparison';
import {
  shareOfMax,
  splitStockEvents,
  stockEventCostMilli,
  wasteTotalCost,
} from '../src/domain/shift-report';
import { parseStockPolicy } from '../src/constants/stock-policy';
import {
  REQUIRED_TABLES,
  autoBackupFileName,
  backupFileName,
  checkSchemaVersion,
  hasSqliteHeader,
  missingTables,
  parseAutoBackupTime,
} from '../src/domain/backup';
import { parseFlag, serializeFlag } from '../src/domain/preferences';
import { matchesSearch } from '../src/domain/catalog-search';
import { toastDurationMs } from '../src/lib/toast-duration';
import { lastLineOfProduct, quantityAfterRemovingOne, unitsByProduct } from '../src/domain/cart-units';
import { fitWithin } from '../src/domain/photo';
import {
  buildCopyText,
  formatCardInput,
  formatPhoneInput,
  isValidCard,
  isValidPhone,
} from '../src/domain/transfer-details';
import { niceCeiling } from '../src/domain/chart';
import {
  bucketDaysFor,
  buildStatistics,
  buildTrend,
  formatHour,
  formatHourRange,
  limitEntries,
  percentShares,
  periodRange,
  type StatItem,
  type StatSale,
  type StatWaste,
} from '../src/domain/statistics';
import {
  expectedAtClose,
  parseExtraWithdrawal,
  parseForeignCash,
  parseOpeningCash,
  parseReceivedTransfers,
} from '../src/domain/shift-close';
import type { ProductCountLine } from '../src/domain/models/product-count';
import {
  buildCountLines,
  countStatus,
  includeInCount,
  parseCounted,
  sortCountLines,
  stepCountText,
  summarizeCount,
  textsFromLines,
  type CountCandidate,
} from '../src/domain/product-count';
import { parseThemeMode, resolveScheme } from '../src/domain/appearance';
import { contrastRatio } from '../src/lib/contrast';
import { palettes } from '../src/theme/palettes';


let failures = 0;

function check(name: string, actual: unknown, expected: unknown): void {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? 'OK    ' : 'FALLA '} ${name}`);
  if (!ok) {
    failures += 1;
    console.log('       esperado:', expected);
    console.log('       recibido:', actual);
  }
}

const NBSP = '\u00A0';

// ---------- Aceite: unidad base = onza ----------
// Libra = 16 onzas. Cuesta 40 CUP la libra (2,5 CUP la onza). Se vende: onza 8, libra 120.
const oilCost = costPerBaseFromPurchase(40, 16000);
check('Aceite: costo por onza (milésimas de CUP)', oilCost, 2500);
check('Aceite: 1,5 libras equivalen a 24 onzas', toBaseQuantity(16000, 1500), 24000);
check('Aceite: 1,5 libras a 120 cuestan', lineTotal(120, 1500), 180);
check('Aceite: ganancia por libra (milésimas)', presentationProfitMilli(120, 16000, oilCost), 80000);
check('Aceite: ganancia por onza suelta (milésimas)', presentationProfitMilli(8, 1000, oilCost), 5500);
check('Aceite: ganancia por onza para mostrar', milliToMoney(presentationProfitMilli(8, 1000, oilCost)), 6);
check('Aceite: vender la libra a 30 es perder dinero', isBelowCost(30, 16000, oilCost), true);
check('Aceite: 40 onzas son 2,5 libras', stockInPresentation(40000, 16000), 2500);

const oilLines: CartLineInput[] = [
  {
    productId: 'aceite',
    presentationId: 'libra',
    productName: 'Aceite',
    presentationName: 'Libra',
    quantityMilli: 1000,
    unitPrice: 120,
    presentationBaseMilli: 16000,
    costPerBaseMilli: oilCost,
  },
  {
    productId: 'aceite',
    presentationId: 'onza',
    productName: 'Aceite',
    presentationName: 'Onza',
    quantityMilli: 3000,
    unitPrice: 8,
    presentationBaseMilli: 1000,
    costPerBaseMilli: oilCost,
  },
];
const oilCart = priceCart(oilLines);
check('Venta 1 libra + 3 onzas: total', oilCart.total, 144);
check('Venta 1 libra + 3 onzas: costo exacto (40 + 7,5)', oilCart.totalCostMilli, 47500);
check('Venta 1 libra + 3 onzas: ganancia exacta (milésimas)', oilCart.profitMilli, 96500);
check(
  'Venta 1 libra + 3 onzas: se descuentan 19 onzas',
  oilCart.lines.reduce((sum, line) => sum + line.baseQuantityMilli, 0),
  19000,
);
check(
  'Stock de 15 onzas no alcanza para 19',
  findStockShortages(oilCart.lines, new Map([['aceite', 15000]])).map((s) => s.requiredMilli),
  [19000],
);
check(
  'Stock de 30 onzas sí alcanza',
  findStockShortages(oilCart.lines, new Map([['aceite', 30000]])),
  [],
);

// ---------- Acumulación: el costo ya no se infla ----------
const singleOunce = priceCart([
  {
    productId: 'aceite',
    presentationId: 'onza',
    productName: 'Aceite',
    presentationName: 'Onza',
    quantityMilli: 1000,
    unitPrice: 8,
    presentationBaseMilli: 1000,
    costPerBaseMilli: oilCost,
  },
]);
check('1 onza: costo exacto (milésimas)', singleOunce.totalCostMilli, 2500);
check(
  '100 ventas de 1 onza: costo acumulado en pesos',
  milliToMoney(singleOunce.totalCostMilli * 100),
  250,
);

// ---------- Cigarro: unidad base = unidad ----------
// Cajetilla = 20 sueltos. Cuesta 15 CUP cada uno. Se vende: suelto 25, cajetilla 400.
const cigarCost = 15000;
const cigarCart = priceCart([
  {
    productId: 'cigarro',
    presentationId: 'cajetilla',
    productName: 'Cigarro',
    presentationName: 'Cajetilla',
    quantityMilli: 1000,
    unitPrice: 400,
    presentationBaseMilli: 20000,
    costPerBaseMilli: cigarCost,
  },
  {
    productId: 'cigarro',
    presentationId: 'suelto',
    productName: 'Cigarro',
    presentationName: 'Suelto',
    quantityMilli: 5000,
    unitPrice: 25,
    presentationBaseMilli: 1000,
    costPerBaseMilli: cigarCost,
  },
]);
check('Cigarro: 1 cajetilla + 5 sueltos, total', cigarCart.total, 525);
check('Cigarro: costo de 25 unidades (milésimas)', cigarCart.totalCostMilli, 375000);
check('Cigarro: ganancia (milésimas)', cigarCart.profitMilli, 150000);
check('Cigarro: compra de 10 cajetillas son 200 unidades', toBaseQuantity(20000, 10000), 200000);
check(
  'Margen 150 sobre 525',
  marginPercent(milliToMoney(cigarCart.profitMilli), cigarCart.total),
  28.6,
);

// ---------- Entrada de texto ----------
check('Cantidad "1,5"', parseQuantityInput('1,5'), 1500);
check('Cantidad "1.25"', parseQuantityInput('1.25'), 1250);
check('Cantidad "0,5"', parseQuantityInput('0,5'), 500);
check('Cantidad ",5"', parseQuantityInput(',5'), 500);
check('Cantidad "12"', parseQuantityInput('12'), 12000);
check('Cantidad con 4 decimales no es válida', parseQuantityInput('1,2345'), null);
check('Cantidad con letras no es válida', parseQuantityInput('abc'), null);
check('Cantidad vacía no es válida', parseQuantityInput(''), null);
check('Dinero "1 250"', parseMoneyInput('1 250'), 1250);
check('Dinero vacío', parseMoneyInput(''), null);

// ---------- Vuelto ----------
check('Vuelto de 2000 para 1250', calculateChange(1250, 2000), { ok: true, change: 750 });
check('Paga justo', calculateChange(1250, 1250), { ok: true, change: 0 });
check('Paga de menos', calculateChange(1250, 1000), { ok: false, missing: 250 });

// ---------- Contador de billetes ----------
check('Hay 14 denominaciones', BILL_DENOMINATIONS.length, 14);
let counts = emptyCounts();
counts = setCount(counts, 500, 2);
counts = setCount(counts, 100, 1);
counts = setCount(counts, 20, 3);
counts = adjustCount(counts, 3, 1);
check('Contador: 2x500 + 1x100 + 3x20 + 1x3', totalOfCounts(counts), 1163);
check('Contador no baja de cero', totalOfCounts(adjustCount(emptyCounts(), 5, -1)), 0);
check('Contador: filas para guardar', toCountRows(counts).length, 4);
check('Contador: ida y vuelta por filas', totalOfCounts(fromCountRows(toCountRows(counts))), 1163);

// ---------- Arqueo ----------
check('Efectivo esperado', expectedCash({ openingCash: 5000, cashSales: 3200, cashIn: 500, cashOut: 1000 }), 7700);
check('Caja cuadra', reconcile(1163, 1163), { status: 'balanced', difference: 0, amount: 0 });
check('Caja con faltante', reconcile(1163, 1100), { status: 'short', difference: -63, amount: 63 });
check('Caja con sobrante', reconcile(1163, 1200), { status: 'over', difference: 37, amount: 37 });

// ---------- Resumen del turno ----------
const summary = buildShiftSummary({
  openingCash: 5000,
  sales: [
    { status: 'completed', paymentMethod: 'cash', total: 144, totalCostMilli: 47500 },
    { status: 'completed', paymentMethod: 'transfer', total: 425, totalCostMilli: 375000 },
    { status: 'voided', paymentMethod: 'cash', total: 300, totalCostMilli: 100000 },
  ],
  cashMovements: [{ direction: 'out', amount: 200 }],
  wastes: [{ quantityMilli: -2000, costPerBaseMilli: 2500 }],
});
check('Resumen: ventas completadas', summary.salesCount, 2);
check('Resumen: ventas anuladas', summary.voidedCount, 1);
check('Resumen: total vendido (sin anuladas)', summary.salesTotal, 569);
check('Resumen: efectivo / transferencia', [summary.cashSales, summary.transferSales], [144, 425]);
check('Resumen: costo de lo vendido (422,5 redondeado una vez)', summary.costOfSales, 423);
check('Resumen: ganancia bruta', summary.grossProfit, 146);
check('Resumen: mermas', summary.wasteCost, 5);
check('Resumen: ganancia neta', summary.netProfit, 141);
check('Resumen: efectivo esperado en caja', summary.expectedCash, 4944);

// ---------- Formato ----------
check('Formato de dinero', formatMoney(1250), `1${NBSP}250`);
check('Formato de dinero negativo', formatMoney(-63), '-63');
check('Formato con moneda', formatCurrency(1250), `1${NBSP}250${NBSP}CUP`);
check('Formato de cantidad 1500', formatQuantity(1500), '1,5');
check('Formato de cantidad 24000', formatQuantity(24000), '24');
check('Formato de cantidad 250', formatQuantity(250), '0,25');

// ---------- Ayudas del formulario de productos ----------
check('Campo de cantidad 1500', quantityToInput(1500), '1,5');
check('Campo de cantidad 16000', quantityToInput(16000), '16');
check('Campo de cantidad 250', quantityToInput(250), '0,25');
check('Campo de cantidad 0', quantityToInput(0), '0');
check('Precio "12,5" no es válido', isMoneyInput('12,5'), false);
check('Precio "1 250" es válido', isMoneyInput('1 250'), true);
check('Precio vacío no es válido', isMoneyInput(''), false);
check('Porcentaje', formatPercent(28.6), '28,6%');
check('Búsqueda ignora tildes y mayúsculas', normalizeText('  ACEÍTE '), 'aceite');
check(
  'Categorías sin repetidos',
  uniqueCategories(['Aceite', 'aceite', null, ' Granos ']),
  ['Aceite', 'Granos'],
);

// ---------- Cobro y ventas pausadas ----------
check('Pago rápido para 144', suggestCashAmounts(144), [144, 200, 500, 1000]);
check('Pago rápido para 1250', suggestCashAmounts(1250), [1250, 2000, 5000, 10000]);
check('Pago rápido cuando ningún billete alcanza', suggestCashAmounts(30000), [30000]);
check('Tiempo: recién pausada', formatElapsed(0, 30_000), 'Ahora');
check('Tiempo: 5 minutos', formatElapsed(0, 5 * 60_000), '5 min');
check('Tiempo: 1 hora 5 minutos', formatElapsed(0, 65 * 60_000), '1 h 5 min');
check('Tiempo: 2 horas justas', formatElapsed(0, 120 * 60_000), '2 h');
check(
  'Venta pausada válida',
  parseHeldSalePayload(
    JSON.stringify({
      lines: [{ presentationId: 'a', quantityMilli: 1500 }],
      paymentMethod: 'cash',
      cashReceivedText: '',
    }),
  )?.lines.length,
  1,
);
check('Venta pausada dañada', parseHeldSalePayload('{"lines":5}'), null);
check('Venta pausada con texto roto', parseHeldSalePayload('no es json'), null);

// ---------- Corrección de ventas ----------
const legacyPayload = parseHeldSalePayload(
  JSON.stringify({
    lines: [{ presentationId: 'a', quantityMilli: 1000 }],
    paymentMethod: 'cash',
    cashReceivedText: '',
  }),
);
check('Venta pausada antigua (sin corrección) sigue válida', legacyPayload?.correction, null);

const correctionPayload = parseHeldSalePayload(
  JSON.stringify({
    lines: [{ presentationId: 'a', quantityMilli: 1000 }],
    paymentMethod: 'transfer',
    cashReceivedText: '',
    correction: { saleId: 'venta-1', number: 3, creditByProduct: { aceite: 19000 } },
  }),
);
check('Venta pausada con corrección: número', correctionPayload?.correction?.number, 3);
check(
  'Venta pausada con corrección: crédito de stock',
  correctionPayload?.correction?.creditByProduct['aceite'],
  19000,
);
check(
  'Corrección con datos incompletos se rechaza',
  parseHeldSalePayload(
    JSON.stringify({
      lines: [],
      paymentMethod: 'cash',
      cashReceivedText: '',
      correction: { saleId: 'venta-1' },
    }),
  ),
  null,
);

// ---------- Inventario ----------
check('Stock agotado', stockLevel(0, 5000), 'out');
check('Stock bajo en el mínimo', stockLevel(5000, 5000), 'low');
check('Stock bajo por debajo del mínimo', stockLevel(3000, 5000), 'low');
check('Stock normal', stockLevel(6000, 5000), 'ok');
check('Sin mínimo configurado nunca es bajo', stockLevel(1000, 0), 'ok');
check(
  'Historial: saldo después de cada movimiento',
  withRunningBalance([{ quantityMilli: -19000 }, { quantityMilli: 160000 }], 141000).map(
    (entry) => entry.balanceAfterMilli,
  ),
  [141000, 160000],
);
check('Compra de 10 cajetillas por 3000: costo por unidad', costPerBaseFromPurchase(3000, 200000), 15000);
check('Compra de 50 onzas por 125: costo por onza', costPerBaseFromPurchase(125, 50000), 2500);

// ---------- Historial y comparativa de turnos ----------
check('Estado de caja: cuadra', statusFromDifference(0), 'balanced');
check('Estado de caja: faltante', statusFromDifference(-63), 'short');
check('Estado de caja: sobrante', statusFromDifference(37), 'over');

check('Comparar: sube 20%', compareMetric(120, 100), {
  current: 120,
  previous: 100,
  difference: 20,
  percent: 20,
  trend: 'up',
});
check('Comparar: baja 50%', compareMetric(50, 100).percent, -50);
check('Comparar: igual', compareMetric(100, 100).trend, 'same');
check('Comparar: base cero no tiene porcentaje', compareMetric(80, 0).percent, null);
check('Comparar: una pérdida que se reduce mejora', compareMetric(-20, -50).percent, 60);

const previousSummary = buildShiftSummary({
  openingCash: 5000,
  sales: [{ status: 'completed', paymentMethod: 'cash', total: 500, totalCostMilli: 200000 }],
  cashMovements: [],
  wastes: [],
});
const shiftComparison = compareShifts(summary, previousSummary);
check('Comparar turnos: total vendido', shiftComparison.salesTotal.percent, 13.8);
check('Comparar turnos: cantidad de ventas', shiftComparison.salesCount.percent, 100);
check('Comparar turnos: ganancia neta baja', shiftComparison.netProfit.trend, 'down');
check('Comparar turnos: porcentaje de la ganancia', shiftComparison.netProfit.percent, -53);

const labelNow = new Date(2026, 11, 25, 9, 0).getTime();
check('Día: hoy', formatDayLabel(new Date(2026, 11, 25, 1, 0).getTime(), labelNow), 'Hoy');
check('Día: ayer a última hora', formatDayLabel(new Date(2026, 11, 24, 23, 30).getTime(), labelNow), 'Ayer');
check('Día: hace tres días', formatDayLabel(new Date(2026, 11, 22, 10, 0).getTime(), labelNow), '22/12/2026');

// ---------- Reporte del turno ----------
check(
  'Merma: costo exacto de un movimiento (milésimas)',
  stockEventCostMilli({ quantityMilli: -2000, costPerBaseMilli: 2500 }),
  5000,
);
check(
  'Mermas: el total se redondea una sola vez (5 + 2,5 = 7,5 a 8)',
  wasteTotalCost([
    { quantityMilli: -2000, costPerBaseMilli: 2500 },
    { quantityMilli: -1000, costPerBaseMilli: 2500 },
  ]),
  8,
);
check(
  'Mermas: coincide con la merma del resumen del turno',
  wasteTotalCost([{ quantityMilli: -2000, costPerBaseMilli: 2500 }]),
  summary.wasteCost,
);

const split = splitStockEvents([
  { type: 'waste' as const, quantityMilli: -1000 },
  { type: 'purchase' as const, quantityMilli: 32000 },
  { type: 'manual_out' as const, quantityMilli: -5000 },
]);
check('Separa mermas del resto del inventario', [split.wastes.length, split.inventory.length], [1, 2]);

check('Barra: la mitad', shareOfMax(50, 100), 50);
check('Barra: el mayor llena toda la barra', shareOfMax(100, 100), 100);
check('Barra: un valor pequeño sigue visible', shareOfMax(1, 1000), 4);
check('Barra: sin datos', shareOfMax(0, 0), 0);

check(
  'Transferencia esperada del resumen (sin ventas anuladas)',
  summary.transferSales,
  425,
);

// ---------- Configuración y respaldo ----------
const sqliteHeader = Uint8Array.from(
  'SQLite format 3\u0000'.split('').map((char) => char.charCodeAt(0)),
);
check('Archivo SQLite reconocido', hasSqliteHeader(sqliteHeader), true);
check('Archivo demasiado corto no es SQLite', hasSqliteHeader(new Uint8Array([1, 2, 3])), false);
check(
  'Archivo de texto no es SQLite',
  hasSqliteHeader(Uint8Array.from('hola mundo, esto no es una base de datos'.split('').map((c) => c.charCodeAt(0)))),
  false,
);

check('Respaldo con todas las tablas', missingTables(REQUIRED_TABLES), []);
check(
  'Respaldo al que le falta una tabla',
  missingTables(REQUIRED_TABLES.filter((table) => table !== 'sales')),
  ['sales'],
);

check('Esquema igual al de la app', checkSchemaVersion(3, 3), 'ok');
check('Esquema anterior se puede migrar', checkSchemaVersion(2, 3), 'ok');
check('Esquema más nuevo se rechaza', checkSchemaVersion(4, 3), 'too-new');
check('Esquema vacío se rechaza', checkSchemaVersion(0, 3), 'invalid');

check(
  'Nombre del archivo de respaldo',
  backupFileName(new Date(2026, 11, 25, 9, 5).getTime()),
  'caja-turnos-respaldo-20261225-0905.db',
);
check('Ida y vuelta del nombre de copia automática', parseAutoBackupTime(autoBackupFileName(1_766_000_000_000)), 1_766_000_000_000);
check('Archivo que no es copia automática', parseAutoBackupTime('otro-archivo.db'), null);

check('Política de stock sin configurar', parseStockPolicy(null), 'block');
check('Política de stock: solo avisar', parseStockPolicy('warn'), 'warn');
check('Política de stock con valor raro', parseStockPolicy('cualquier-cosa'), 'block');

// ---------- Ajustes de tipo sí/no ----------
check('Ajuste sin guardar usa el valor por defecto (activado)', parseFlag(null, true), true);
check('Ajuste sin guardar usa el valor por defecto (desactivado)', parseFlag(null, false), false);
check('Ajuste guardado como activado', parseFlag('1', false), true);
check('Ajuste guardado como desactivado', parseFlag('0', true), false);
check('Ajuste dañado usa el valor por defecto', parseFlag('basura', true), true);
check('Guardar activado', serializeFlag(true), '1');
check('Guardar desactivado', serializeFlag(false), '0');

// ---------- Búsqueda de productos ----------
const searchable = { name: 'Aceite', presentations: [{ price: 8 }, { price: 120 }] };
check('Búsqueda vacía muestra todo', matchesSearch(searchable, ''), true);
check('Búsqueda por parte del nombre', matchesSearch(searchable, 'ace'), true);
check('Búsqueda ignora tildes y mayúsculas', matchesSearch(searchable, 'ACEÍTE'), true);
check('Búsqueda por precio de una presentación', matchesSearch(searchable, '120'), true);
check('Búsqueda por el otro precio', matchesSearch(searchable, '8'), true);
check('El precio debe ser exacto', matchesSearch(searchable, '12'), false);
check('Un precio que no existe no coincide', matchesSearch(searchable, '240'), false);
check('Texto que no coincide', matchesSearch(searchable, 'jabón'), false);
check(
  'Un número en el nombre también coincide',
  matchesSearch({ name: 'Jabón 240', presentations: [{ price: 50 }] }, '240'),
  true,
);
check('Precio con espacio separador de miles', matchesSearch({ name: 'Radio', presentations: [{ price: 1250 }] }, '1250 '), true);

// ---------- Duración de los avisos ----------
check('Aviso de éxito sin detalle', toastDurationMs('success', false), 2800);
check('Aviso de éxito con detalle dura más', toastDurationMs('success', true), 4000);
check('Aviso informativo', toastDurationMs('info', false), 2800);
check('Error sin detalle dura más que un éxito', toastDurationMs('error', false), 5000);
check('Advertencia con detalle', toastDurationMs('warning', true), 6200);

// ---------- Quitar productos desde Vender ----------
const lineOwners: Record<string, string> = { libra: 'aceite', onza: 'aceite', jabon: 'jabon' };
const productOf = (presentationId: string) => lineOwners[presentationId];
const saleLines = [
  { presentationId: 'libra', quantityMilli: 1000 },
  { presentationId: 'jabon', quantityMilli: 2000 },
  { presentationId: 'onza', quantityMilli: 3000 },
];

check('Unidades del aceite (libra + onzas)', unitsByProduct(saleLines, productOf).get('aceite'), 4000);
check('Unidades del jabón', unitsByProduct(saleLines, productOf).get('jabon'), 2000);
check('Producto que no está en la venta', unitsByProduct(saleLines, productOf).get('galleta'), undefined);
check(
  'Última línea agregada del aceite',
  lastLineOfProduct(saleLines, productOf, 'aceite')?.presentationId,
  'onza',
);
check('Última línea de un producto que no está', lastLineOfProduct(saleLines, productOf, 'galleta'), null);
check('Quitar una unidad de 3', quantityAfterRemovingOne(3000), 2000);
check('Quitar la única unidad', quantityAfterRemovingOne(1000), 0);
check('Quitar una unidad de 1,5', quantityAfterRemovingOne(1500), 500);
check('Media unidad se quita entera', quantityAfterRemovingOne(500), 0);

// ---------- Fotos ----------
check('Foto horizontal grande se reduce por el ancho', fitWithin(4000, 3000, 480), { width: 480 });
check('Foto vertical grande se reduce por el alto', fitWithin(3000, 4000, 480), { height: 480 });
check('Foto cuadrada grande', fitWithin(2000, 2000, 480), { width: 480 });
check('Foto pequeña no se toca', fitWithin(400, 300, 480), null);
check('Foto justo del tamaño máximo no se toca', fitWithin(480, 360, 480), null);
check('Medidas inválidas no se tocan', fitWithin(0, 300, 480), null);

// ---------- Compra rápida: botones de efectivo ----------
check('Botones para 144: justo y dos billetes', suggestCashAmounts(144, 2), [144, 200, 500]);
check('Botones para 1000: justo y los dos billetes siguientes', suggestCashAmounts(1000, 2), [1000, 2000, 5000]);
check('Botones para 500: el billete de 1000 es el primero mayor', suggestCashAmounts(500, 2), [500, 1000, 2000]);
check('Botones para un total que ningún billete cubre', suggestCashAmounts(30000, 2), [30000]);
check('Botones para un total de cero', suggestCashAmounts(0, 2), [0, 1, 3]);

// ---------- Datos de la transferencia ----------
check('Tarjeta se agrupa de 4 en 4', formatCardInput('9224959873843948'), '9224 9598 7384 3948');
check('Tarjeta con espacios, guiones y sobrantes', formatCardInput('9224 9598-abc 7384 3948 99'), '9224 9598 7384 3948');
check('Tarjeta a medias', formatCardInput('92249'), '9224 9');
check('Tarjeta de cuatro dígitos sin espacio al final', formatCardInput('9224'), '9224');
check('Móvil: solo dígitos y máximo 8', formatPhoneInput('5009-5329 77'), '50095329');
check('Tarjeta vacía es válida', isValidCard(''), true);
check('Tarjeta de 16 dígitos es válida', isValidCard('9224 9598 7384 3948'), true);
check('Tarjeta de 15 dígitos no es válida', isValidCard('9224 9598 7384 394'), false);
check('Móvil de 8 dígitos es válido', isValidPhone('50095329'), true);
check('Móvil vacío es válido', isValidPhone(''), true);
check('Móvil de 7 dígitos no es válido', isValidPhone('5009532'), false);
check(
  'Texto para copiar con los dos datos',
  buildCopyText('9224959873843948', '50095329'),
  '9224 9598 7384 3948\nConfirmar al teléfono: 50095329',
);
check('Texto para copiar solo con la tarjeta', buildCopyText('9224959873843948', ''), '9224 9598 7384 3948');
check('Texto para copiar solo con el móvil', buildCopyText('', '50095329'), 'Confirmar al teléfono: 50095329');
check('Sin datos no hay nada que copiar', buildCopyText('', ''), null);

// ---------- Estadísticas ----------
const statNow = new Date(2026, 11, 25, 12, 0).getTime();
const statAt = (day: number, hour: number, minute = 0) =>
  new Date(2026, 11, day, hour, minute).getTime();

const statSales: StatSale[] = [
  { createdAt: statAt(25, 9, 30), paymentMethod: 'cash', total: 100, totalCostMilli: 40000 },
  { createdAt: statAt(25, 15, 10), paymentMethod: 'transfer', total: 300, totalCostMilli: 120000 },
  { createdAt: statAt(24, 15, 45), paymentMethod: 'cash', total: 200, totalCostMilli: 20000 },
  { createdAt: statAt(20, 10, 0), paymentMethod: 'cash', total: 50, totalCostMilli: 20000 },
  // Periodo anterior (12 al 18 de diciembre)
  { createdAt: statAt(15, 11, 0), paymentMethod: 'cash', total: 200, totalCostMilli: 100000 },
  // Demasiado antigua: no cuenta
  { createdAt: new Date(2026, 10, 1, 10).getTime(), paymentMethod: 'cash', total: 999, totalCostMilli: 0 },
];

const statItems: StatItem[] = [
  { saleId: 's1', createdAt: statAt(25, 9, 30), productId: 'a', productName: 'Aceite', category: 'Aceites', baseUnit: 'onzas', lineTotal: 100, lineCostMilli: 40000 },
  { saleId: 's2', createdAt: statAt(25, 15, 10), productId: 'a', productName: 'Aceite', category: 'Aceites', baseUnit: 'onzas', lineTotal: 200, lineCostMilli: 80000 },
  { saleId: 's2', createdAt: statAt(25, 15, 10), productId: 'b', productName: 'Jabón', category: null, baseUnit: 'unidades', lineTotal: 100, lineCostMilli: 40000 },
  { saleId: 's3', createdAt: statAt(24, 15, 45), productId: 'b', productName: 'Jabón', category: null, baseUnit: 'unidades', lineTotal: 200, lineCostMilli: 20000 },
  { saleId: 's4', createdAt: statAt(20, 10, 0), productId: 'a', productName: 'Aceite', category: 'Aceites', baseUnit: 'onzas', lineTotal: 50, lineCostMilli: 20000 },
];

const statWastes: StatWaste[] = [
  { quantityMilli: -2000, costPerBaseMilli: 2500, createdAt: statAt(24, 10, 0) },
];

const statProducts = [
  { id: 'a', name: 'Aceite', stockMilli: 5000, baseUnit: 'onzas' },
  { id: 'b', name: 'Jabón', stockMilli: 1000, baseUnit: 'unidades' },
  { id: 'c', name: 'Galleta', stockMilli: 3000, baseUnit: 'unidades' },
  { id: 'd', name: 'Agotado', stockMilli: 0, baseUnit: 'unidades' },
];

const stats = buildStatistics({
  now: statNow,
  days: 7,
  sales: statSales,
  items: statItems,
  wastes: statWastes,
  products: statProducts,
});

const statRange = periodRange(statNow, 7);
check('Periodo: empieza hace 7 días', statRange.start, new Date(2026, 11, 19).getTime());
check('Periodo: termina al empezar mañana', statRange.end, new Date(2026, 11, 26).getTime());
check('Periodo anterior empieza 7 días antes', statRange.previousStart, new Date(2026, 11, 12).getTime());

check('Total vendido del periodo', stats.current.total, 650);
check('Cantidad de ventas del periodo', stats.current.count, 4);
check('Ticket promedio', stats.current.averageTicket, 163);
check('Costo de lo vendido', stats.current.costOfSales, 200);
check('Mermas del periodo', stats.current.wasteCost, 5);
check('Ganancia neta del periodo', stats.current.netProfit, 445);
check('Total del periodo anterior', stats.previous.total, 200);
check('Ganancia del periodo anterior', stats.previous.netProfit, 100);
check('Cambio del total vendido', stats.totalDelta.percent, 225);
check('Cambio de la ganancia neta', stats.profitDelta.percent, 345);

check('Ventas por día', stats.trend.map((point) => point.total), [0, 50, 0, 0, 0, 200, 400]);
check(
  'Etiquetas de la semana',
  stats.trend.map((point) => point.label),
  ['Sáb', 'Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie'],
);
check('Ganancia de los dos últimos días', stats.trend.slice(-2).map((point) => point.profit), [180, 240]);
check('Hasta 31 días es por día', bucketDaysFor(30), 1);
check('Más de 31 días es por semana', bucketDaysFor(90), 7);
check('90 días dan 13 semanas', buildTrend([], statRange.start, 90).length, 13);
check('30 días dan 30 puntos', buildTrend([], statRange.start, 30).length, 30);

check('Ventas a las 3 pm', stats.hours.count[15], 2);
check('Ventas por día de la semana (lunes a domingo)', stats.weekdays.count, [0, 0, 0, 1, 2, 0, 1]);
check('Efectivo y transferencia', stats.payment, { cash: 350, transfer: 300 });
check('Categorías', stats.categories, [
  { name: 'Aceites', total: 350 },
  { name: 'Sin categoría', total: 300 },
]);
check('Más vendidos por dinero', stats.topBySales.map((product) => product.name), ['Aceite', 'Jabón']);
check('Más vendidos por ganancia', stats.topByProfit.map((product) => product.name), ['Jabón', 'Aceite']);
check('Ganancia del aceite', stats.topBySales[0]?.profit, 210);
check(
  'Horario pico del jabón',
  stats.productPeaks.find((peak) => peak.name === 'Jabón')?.peakHour,
  15,
);
check(
  'Ventas del jabón en su hora pico',
  stats.productPeaks.find((peak) => peak.name === 'Jabón')?.peakSales,
  2,
);
check('Productos con stock y sin ventas', stats.withoutSales.map((product) => product.name), ['Galleta']);

check('Hora: medianoche', formatHour(0), '12 am');
check('Hora: mediodía', formatHour(12), '12 pm');
check('Hora: 3 de la tarde', formatHour(15), '3 pm');
check('Rango de horas', formatHourRange(15), '3 pm - 4 pm');
check('Rango de horas que cruza la medianoche', formatHourRange(23), '11 pm - 12 am');

check('Porcentajes iguales suman 100', percentShares([1, 1, 1]), [34, 33, 33]);
check('Porcentajes de dos mitades', percentShares([50, 50]), [50, 50]);
check('Porcentajes sin datos', percentShares([0, 0]), [0, 0]);
check('Porcentajes con resto', percentShares([1, 2]), [33, 67]);

check(
  'Categorías limitadas a 3 más "Otras"',
  limitEntries(
    [
      { name: 'a', total: 5 },
      { name: 'b', total: 3 },
      { name: 'c', total: 2 },
      { name: 'd', total: 1 },
    ],
    3,
  ),
  [
    { name: 'a', total: 5 },
    { name: 'b', total: 3 },
    { name: 'Otras', total: 3 },
  ],
);

check('Eje del gráfico para 0', niceCeiling(0), 1);
check('Eje del gráfico para 7', niceCeiling(7), 8);
check('Eje del gráfico para 120', niceCeiling(120), 150);
check('Eje del gráfico para 1 250', niceCeiling(1250), 1500);
check('Eje del gráfico para 1 000', niceCeiling(1000), 1000);

// ---------- Cierre de turno: orden y retiros ----------
check('Billetes de mayor a menor: empieza en 20 000', BILL_DENOMINATIONS_DESC[0], 20000);
check('Billetes de mayor a menor: termina en 1', BILL_DENOMINATIONS_DESC[BILL_DENOMINATIONS_DESC.length - 1], 1);
check('Siguen siendo 14 billetes', BILL_DENOMINATIONS_DESC.length, 14);
check(
  'El orden original no se modificó',
  [BILL_DENOMINATIONS[0], BILL_DENOMINATIONS[13]],
  [1, 20000],
);

check('Retiro vacío es cero', parseExtraWithdrawal('', 1000), { ok: true, amount: 0 });
check('Retiro válido', parseExtraWithdrawal('200', 1000), { ok: true, amount: 200 });
check('Retiro con separador de miles', parseExtraWithdrawal('1 000', 1000), { ok: true, amount: 1000 });
check('Retiro igual al máximo', parseExtraWithdrawal('1000', 1000), { ok: true, amount: 1000 });
check('Retiro mayor que lo esperado', parseExtraWithdrawal('1 500', 1000), { ok: false, reason: 'too-high' });
check('Retiro con decimales', parseExtraWithdrawal('12,5', 1000), { ok: false, reason: 'invalid' });
check('Retiro con letras', parseExtraWithdrawal('abc', 1000), { ok: false, reason: 'invalid' });

check(
  'Esperado al cerrar con un retiro extra',
  expectedAtClose({ openingCash: 1000, cashSales: 3000, cashIn: 100, cashOut: 200, extraWithdrawal: 300 }),
  3600,
);
check(
  'Esperado al cerrar sin retiro extra',
  expectedAtClose({ openingCash: 1000, cashSales: 3000, cashIn: 100, cashOut: 200, extraWithdrawal: 0 }),
  3900,
);

// ---------- Cierre de turno: fondo, divisas y transferencias ----------
check('Fondo inicial válido', parseOpeningCash('1 000'), { ok: true, amount: 1000 });
check('Fondo inicial cero', parseOpeningCash('0'), { ok: true, amount: 0 });
check('Fondo inicial vacío', parseOpeningCash(''), { ok: false, reason: 'empty' });
check('Fondo inicial con decimales', parseOpeningCash('10,5'), { ok: false, reason: 'invalid' });

check('Dólares: 1 a 970', parseForeignCash('1', '970'), {
  ok: true,
  value: { amount: 1, rate: 970, cupValue: 970 },
});
check('Dólares: 3 a 400', parseForeignCash('3', '400'), {
  ok: true,
  value: { amount: 3, rate: 400, cupValue: 1200 },
});
check('Dólares: cantidad vacía con tasa', parseForeignCash('', '970'), {
  ok: true,
  value: { amount: 0, rate: 970, cupValue: 0 },
});
check('Dólares: todo vacío', parseForeignCash('', ''), {
  ok: true,
  value: { amount: 0, rate: 0, cupValue: 0 },
});
check('Dólares sin tasa', parseForeignCash('2', ''), { ok: false, field: 'rate', reason: 'missing-rate' });
check('Dólares con tasa cero', parseForeignCash('2', '0'), { ok: false, field: 'rate', reason: 'missing-rate' });
check('Dólares con cantidad inválida', parseForeignCash('1,5', '970'), { ok: false, field: 'amount', reason: 'invalid' });
check('Dólares con tasa inválida', parseForeignCash('1', 'abc'), { ok: false, field: 'rate', reason: 'invalid' });

check(
  'Tu ejemplo: 3000 vendidos, 1 dólar a 970, se cuentan 2030',
  expectedAtClose({
    openingCash: 0,
    cashSales: 3000,
    cashIn: 0,
    cashOut: 0,
    extraWithdrawal: 0,
    foreignCup: 970,
  }),
  2030,
);
check(
  'Con dólares y euros, fondo y retiro',
  expectedAtClose({
    openingCash: 1000,
    cashSales: 3000,
    cashIn: 100,
    cashOut: 200,
    extraWithdrawal: 300,
    foreignCup: 970 + 1200,
  }),
  1430,
);
check(
  'Un dólar que paga 900 con 70 de vuelto deja 70 menos en la caja',
  expectedAtClose({
    openingCash: 500,
    cashSales: 900,
    cashIn: 0,
    cashOut: 0,
    extraWithdrawal: 0,
    foreignCup: 970,
  }),
  430,
);

check('Transferencias recibidas vacías', parseReceivedTransfers(''), { ok: true, amount: null });
check('Transferencias recibidas', parseReceivedTransfers('1 500'), { ok: true, amount: 1500 });
check('Transferencias con decimales', parseReceivedTransfers('1,5'), { ok: false });
check('Transferencias cuadran', reconcile(1500, 1500).status, 'balanced');
check('Transferencias faltan', reconcile(1500, 1400), { status: 'short', difference: -100, amount: 100 });

// ---------- Conteo de productos ----------
check('Con stock entra al conteo', includeInCount({ expectedMilli: 5000, startMilli: 5000, soldMilli: 0 }), true);
check('Sin stock pero tenía al empezar (se agotó)', includeInCount({ expectedMilli: 0, startMilli: 3000, soldMilli: 3000 }), true);
check('Sin stock, vendió durante el turno', includeInCount({ expectedMilli: 0, startMilli: 0, soldMilli: 4000 }), true);
check('Sin stock y sin movimiento no entra', includeInCount({ expectedMilli: 0, startMilli: 0, soldMilli: 0 }), false);

check('Conteo: cuadra', countStatus(10000, 10000), 'exact');
check('Conteo: falta', countStatus(10000, 8000), 'short');
check('Conteo: sobra', countStatus(10000, 12000), 'over');
check('Conteo: sin contar', countStatus(10000, null), 'uncounted');

check('Escrito vacío', parseCounted(''), { kind: 'empty' });
check('Escrito con solo espacios', parseCounted('   '), { kind: 'empty' });
check('Escrito entero', parseCounted('8'), { kind: 'value', milli: 8000 });
check('Escrito con decimal', parseCounted('1,5'), { kind: 'value', milli: 1500 });
check('Escrito con 4 decimales', parseCounted('1,2345'), { kind: 'invalid' });
check('Escrito con letras', parseCounted('abc'), { kind: 'invalid' });

check('Más desde vacío empieza en 1', stepCountText('', 1000), '1');
check('Más suma una unidad', stepCountText('5', 1000), '6');
check('Menos resta una unidad con decimales', stepCountText('1,5', -1000), '0,5');
check('Menos nunca baja de cero', stepCountText('0', -1000), '0');
check('Menos desde vacío queda en cero', stepCountText('', -1000), '0');
check('Más sobre un texto inválido parte de cero', stepCountText('abc', 1000), '1');

const countCandidates: CountCandidate[] = [
  { productId: 'a', name: 'Aceite', baseUnit: 'onzas', startMilli: 160000, soldMilli: 19000, otherMilli: 0, expectedMilli: 141000 },
  { productId: 'b', name: 'Jabón', baseUnit: 'unidades', startMilli: 10000, soldMilli: 4000, otherMilli: -1000, expectedMilli: 5000 },
];
const builtLines = buildCountLines(countCandidates, { a: '141', b: '' });
check('Línea contada', builtLines[0]?.countedMilli, 141000);
check('Línea sin contar', builtLines[1]?.countedMilli, null);
check('La línea conserva lo vendido y lo esperado', [builtLines[1]?.soldMilli, builtLines[1]?.expectedMilli], [4000, 5000]);
check('Ida y vuelta de los textos', textsFromLines(builtLines), { a: '141' });

const mkLine = (productId: string, expectedMilli: number, countedMilli: number | null): ProductCountLine => ({
  productId,
  productName: productId,
  baseUnit: 'unidades',
  startMilli: expectedMilli,
  soldMilli: 0,
  otherMilli: 0,
  expectedMilli,
  countedMilli,
});
const mixedLines = [
  mkLine('exacto', 5000, 5000),
  mkLine('sobra', 5000, 6000),
  mkLine('sin-contar', 5000, null),
  mkLine('falta', 5000, 3000),
];
check('Resumen del conteo', summarizeCount(mixedLines), {
  total: 4,
  counted: 3,
  exact: 1,
  short: 1,
  over: 1,
  uncounted: 1,
});
check(
  'Primero los que faltan, luego sobran, sin contar y los que cuadran',
  sortCountLines(mixedLines).map((line) => line.productId),
  ['falta', 'sobra', 'sin-contar', 'exacto'],
);
check('Resumen de un conteo vacío', summarizeCount([]).total, 0);

// ---------- Tema claro y oscuro ----------
check('Tema sin guardar es automático', parseThemeMode(null), 'system');
check('Tema oscuro guardado', parseThemeMode('dark'), 'dark');
check('Tema claro guardado', parseThemeMode('light'), 'light');
check('Tema dañado vuelve al automático', parseThemeMode('basura'), 'system');
check('Automático con el teléfono en oscuro', resolveScheme('system', 'dark'), 'dark');
check('Automático con el teléfono en claro', resolveScheme('system', 'light'), 'light');
check('Automático sin saber el tema del teléfono', resolveScheme('system', null), 'light');
check('Claro ignora al teléfono', resolveScheme('light', 'dark'), 'light');
check('Oscuro ignora al teléfono', resolveScheme('dark', undefined), 'dark');

check('Contraste: negro sobre blanco', Math.round(contrastRatio('#000000', '#FFFFFF')), 21);
check('Contraste: un color consigo mismo', contrastRatio('#336699', '#336699'), 1);

check(
  'Los dos temas tienen exactamente los mismos colores',
  Object.keys(palettes.light).sort(),
  Object.keys(palettes.dark).sort(),
);

const HEX = /^#[0-9A-F]{6}$/i;
for (const scheme of ['light', 'dark'] as const) {
  const palette = palettes[scheme];
  const label = `Tema ${scheme}`;

  const solid = Object.entries(palette)
    .filter(([key]) => key !== 'overlay' && key !== 'chartPalette')
    .map(([, value]) => value as string);
  check(`${label}: colores sólidos bien escritos`, solid.every((value) => HEX.test(value)), true);
  check(`${label}: colores de los gráficos`, palette.chartPalette.every((value) => HEX.test(value)), true);
  check(`${label}: seis colores en los gráficos`, palette.chartPalette.length, 6);

  check(`${label}: texto sobre el fondo se lee muy bien`, contrastRatio(palette.text, palette.background) >= 7, true);
  check(`${label}: texto sobre las tarjetas se lee muy bien`, contrastRatio(palette.text, palette.surface) >= 7, true);
  check(
    `${label}: texto secundario sobre las tarjetas`,
    contrastRatio(palette.textSecondary, palette.surface) >= 4.5,
    true,
  );
  check(
    `${label}: texto secundario sobre el fondo`,
    contrastRatio(palette.textSecondary, palette.background) >= 4.5,
    true,
  );
  check(`${label}: texto tenue sobre las tarjetas`, contrastRatio(palette.textMuted, palette.surface) >= 3, true);
  check(`${label}: texto tenue sobre el fondo`, contrastRatio(palette.textMuted, palette.background) >= 3, true);
  check(
    `${label}: texto de los botones principales`,
    contrastRatio(palette.onPrimary, palette.primary) >= 4.5,
    true,
  );
  check(
    `${label}: texto de los botones de peligro`,
    contrastRatio(palette.onPrimary, palette.danger) >= 4.5,
    true,
  );
  check(
    `${label}: éxito sobre su fondo suave`,
    contrastRatio(palette.success, palette.successSoft) >= 4.5,
    true,
  );
  check(
    `${label}: error sobre su fondo suave`,
    contrastRatio(palette.danger, palette.dangerSoft) >= 4.5,
    true,
  );
  check(
    `${label}: aviso sobre su fondo suave`,
    contrastRatio(palette.warning, palette.warningSoft) >= 4.5,
    true,
  );
}

if (failures > 0) {
  throw new Error(`${failures} comprobaciones fallaron`);
}
console.log('\nTodo correcto.');