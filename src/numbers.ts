import { fontFamily, fontFamilyTabular } from './tokens.js'

/**
 * Saneamiento de números para los componentes del kit que reciben un
 * valor numérico desde afuera (viene de una consulta, un cálculo, o un
 * dato mal cargado) y lo tienen que poder mostrar sin romper el
 * layout ni mostrar literalmente "NaN"/"Infinity" en un PDF.
 *
 * Dos variantes, porque el comportamiento correcto depende del
 * componente:
 *
 * - `toSafeNumber`: para los componentes existentes (ProgressBar,
 *   StatusChips, CantidadCell, PorcentajeCell,
 *   DestacarSiPositivoCell, PuntosCell, RankBadge, KpiCard) --
 *   solo NaN/Infinity/-Infinity/null/undefined pasan a 0, un número
 *   negativo válido se conserva (puede tener sentido, ej. una
 *   diferencia contra la etapa anterior).
 * - `toSafeChartNumber`: para los componentes de gráficos nuevos
 *   (StackedBar, HorizontalBarChart, ColumnChart) -- además recorta
 *   los negativos a 0, porque un valor negativo no tiene una
 *   representación razonable en una barra o columna.
 */
export function toSafeNumber(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  return value
}

export function toSafeChartNumber(value: unknown): number {
  const n = toSafeNumber(value)
  return n < 0 ? 0 : n
}

/**
 * Formato de números del kit (es-AR): punto como separador de miles
 * -- también en los de 4 dígitos (`1.861`; `Intl` con `es-AR` los deja
 * sin separador, y la app ya manda "1.861" como texto) -- y coma como
 * separador decimal. Sin depender de `Intl`/ICU, así sale igual en
 * Node y en el navegador. Enteros sin decimales; con decimales, hasta
 * `maxDecimals` (2 por defecto) sin ceros de relleno salvo que
 * `minDecimals` los pida. NaN/Infinity/no-números cuentan como 0.
 */
export function formatNumber(value: unknown, opts?: { maxDecimals?: number; minDecimals?: number }): string {
  const maxDecimals = Math.max(0, opts?.maxDecimals ?? 2)
  const minDecimals = Math.min(maxDecimals, Math.max(0, opts?.minDecimals ?? 0))
  const n = toSafeNumber(value)
  const fixed = Math.abs(n).toFixed(maxDecimals)
  let [int, dec = ''] = fixed.split('.')
  while (dec.length > minDecimals && dec.endsWith('0')) dec = dec.slice(0, -1)
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const negative = n < 0 && /[1-9]/.test(`${int}${dec}`)
  return `${negative ? '-' : ''}${grouped}${dec ? `,${dec}` : ''}`
}

/** `formatNumber` + " %" (con espacio, como se escribe en es-AR). */
export function formatPercent(value: unknown, opts?: { maxDecimals?: number; minDecimals?: number }): string {
  return `${formatNumber(value, opts)} %`
}

/** Si `text` es "un número" para el kit: solo cifras y los signos de
 * un número (`. , % + - − – /` y espacios), con al menos una cifra.
 * Esos textos se dibujan con la familia de cifras tabulares (ver
 * `fontFor`) para que las columnas de números queden alineadas. */
export function isNumericText(text: string): boolean {
  return /^[\d.,%+\-\u2212\u2013/\s]*\d[\d.,%+\-\u2212\u2013/\s]*$/.test(text)
}

/** La familia de fuente que corresponde a `text`: Encode Sans con
 * cifras tabulares si es un número, Encode Sans a secas si no. */
export function fontFor(text: unknown): string {
  return typeof text === 'string' && isNumericText(text) ? fontFamilyTabular : fontFamily
}
