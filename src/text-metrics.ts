/**
 * Medición real de texto en Encode Sans, para los componentes de
 * gráficos (truncar labels, armar leyendas que envuelven, decidir si
 * rotar los labels del eje X, etc.) -- nunca por longitud de
 * caracteres (`text.length * constante`), que no sirve con una
 * tipografía proporcional ni con los distintos pesos del kit.
 *
 * Usa `fontkit` (la misma librería que usa @react-pdf/renderer
 * internamente para el shaping) abriendo los mismos TTF estáticos que
 * `ensureFontsRegistered` ya registra, así el ancho medido coincide
 * con el que @react-pdf/renderer efectivamente dibuja (incluyendo
 * kerning) -- verificado con <0,01% de error contra texto ya
 * posicionado (pdftotext -bbox, ver tests/text-metrics.test.mjs).
 *
 * La decisión de wrap de Yoga dentro de un contenedor de ancho fijo
 * tiene su propio margen interno de hasta ~3% del ancho del texto
 * (medido empíricamente, no documentado por @react-pdf/renderer), por
 * lo que `textWidth()` puede sobrestimar levemente cuánto entra en un
 * contenedor angosto. Siempre en el sentido seguro: trunca/envuelve
 * un poco antes de lo estrictamente necesario, nunca después (nunca
 * se desborda).
 */
import * as fontkit from 'fontkit'
import { isNumericText } from './numbers.js'
import {
  ENCODE_SANS_LIGHT_DATA_URL,
  ENCODE_SANS_REGULAR_DATA_URL,
  ENCODE_SANS_MEDIUM_DATA_URL,
  ENCODE_SANS_SEMI_BOLD_DATA_URL,
  ENCODE_SANS_BOLD_DATA_URL,
  ENCODE_SANS_EXTRA_BOLD_DATA_URL,
  ENCODE_SANS_TABULAR_LIGHT_DATA_URL,
  ENCODE_SANS_TABULAR_REGULAR_DATA_URL,
  ENCODE_SANS_TABULAR_MEDIUM_DATA_URL,
  ENCODE_SANS_TABULAR_SEMI_BOLD_DATA_URL,
  ENCODE_SANS_TABULAR_BOLD_DATA_URL,
  ENCODE_SANS_TABULAR_EXTRA_BOLD_DATA_URL,
} from './generated-assets.js'

/** `tabular: true` mide con la familia de cifras tabulares (la que
 * usa `fontFor` para los textos numéricos); por defecto, Encode Sans. */
export type TextStyleSpec = { size: number; weight: number; tabular?: boolean }

const DATA_URL_BY_WEIGHT: Record<number, string> = {
  300: ENCODE_SANS_LIGHT_DATA_URL,
  400: ENCODE_SANS_REGULAR_DATA_URL,
  500: ENCODE_SANS_MEDIUM_DATA_URL,
  600: ENCODE_SANS_SEMI_BOLD_DATA_URL,
  700: ENCODE_SANS_BOLD_DATA_URL,
  800: ENCODE_SANS_EXTRA_BOLD_DATA_URL,
}

const TABULAR_DATA_URL_BY_WEIGHT: Record<number, string> = {
  300: ENCODE_SANS_TABULAR_LIGHT_DATA_URL,
  400: ENCODE_SANS_TABULAR_REGULAR_DATA_URL,
  500: ENCODE_SANS_TABULAR_MEDIUM_DATA_URL,
  600: ENCODE_SANS_TABULAR_SEMI_BOLD_DATA_URL,
  700: ENCODE_SANS_TABULAR_BOLD_DATA_URL,
  800: ENCODE_SANS_TABULAR_EXTRA_BOLD_DATA_URL,
}

function dataUrlToBuffer(dataUrl: string): Buffer {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
  return Buffer.from(base64, 'base64')
}

function closestRegisteredWeight(weight: number): number {
  const weights = Object.keys(DATA_URL_BY_WEIGHT).map(Number)
  return weights.reduce((closest, w) => (Math.abs(w - weight) < Math.abs(closest - weight) ? w : closest))
}

const fontCache = new Map<string, fontkit.Font>()

function getFont(weight: number, tabular = false): fontkit.Font {
  const resolvedWeight = closestRegisteredWeight(weight)
  const cacheKey = `${tabular ? 't' : 'p'}${resolvedWeight}`
  const cached = fontCache.get(cacheKey)
  if (cached) return cached

  const dataUrl = (tabular ? TABULAR_DATA_URL_BY_WEIGHT : DATA_URL_BY_WEIGHT)[resolvedWeight]
  const opened = fontkit.create(dataUrlToBuffer(dataUrl))
  // Los TTF del kit son instancias estáticas (no colecciones), nunca
  // devuelven un FontCollection.
  const font = opened as fontkit.Font
  fontCache.set(cacheKey, font)
  return font
}

const widthCache = new Map<string, number>()

/** Ancho real, en puntos, de `text` con el tamaño y peso dados -- con
 * kerning, igual que lo que @react-pdf/renderer termina dibujando. */
export function textWidth(text: string, style: TextStyleSpec): number {
  if (text === '') return 0

  const key = `${style.tabular ? 't' : 'p'}${style.weight}:${style.size}:${text}`
  const cached = widthCache.get(key)
  if (cached !== undefined) return cached

  const font = getFont(style.weight, style.tabular)
  const run = font.layout(text)
  const scale = style.size / font.unitsPerEm
  const width = run.positions.reduce((sum, p) => sum + p.xAdvance, 0) * scale

  widthCache.set(key, width)
  return width
}

/** Si `text` entra, sin cortar, en `maxWidth` puntos. */
export function fitsInWidth(text: string, maxWidth: number, style: TextStyleSpec): boolean {
  return textWidth(text, style) <= maxWidth
}

const ELLIPSIS = '…'

/** Trunca `text` en el último carácter que entra en `maxWidth`,
 * agregando "…" -- nunca devuelve un texto cuyo ancho medido supere
 * `maxWidth` (salvo que ni "…" solo entre, en cuyo caso devuelve ''). */
export function fitText(text: string, maxWidth: number, style: TextStyleSpec): { text: string; truncated: boolean } {
  if (fitsInWidth(text, maxWidth, style)) {
    return { text, truncated: false }
  }
  if (!fitsInWidth(ELLIPSIS, maxWidth, style)) {
    return { text: '', truncated: true }
  }

  let lo = 0
  let hi = text.length
  let best = ELLIPSIS

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2)
    const candidate = `${text.slice(0, mid).trimEnd()}${ELLIPSIS}`
    if (fitsInWidth(candidate, maxWidth, style)) {
      best = candidate
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }

  return { text: best, truncated: true }
}

/** Envuelve `text` en hasta `maxLines` líneas de `maxWidth` puntos
 * (word-wrap, nunca corta una palabra a la mitad), truncando la
 * última línea con "…" si no entran todas las palabras. */
export function wrapText(
  text: string,
  maxWidth: number,
  style: TextStyleSpec,
  maxLines: number,
): { lines: string[]; truncated: boolean } {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return { lines: [], truncated: false }

  const lines: string[] = []
  let current = ''
  let i = 0
  let forcedTruncation = false

  while (i < words.length && lines.length < maxLines) {
    const word = words[i]
    if (current === '' && !fitsInWidth(word, maxWidth, style)) {
      // Una palabra que no entra ni sola en maxWidth -- antes se
      // dejaba pasar tal cual (desbordaba sin "…", porque no quedaban
      // más palabras para marcar la línea como truncada). Se trunca
      // acá mismo, como su propia línea.
      lines.push(fitText(word, maxWidth, style).text)
      forcedTruncation = true
      i++
      continue
    }

    const candidate = current ? `${current} ${word}` : word
    if (current === '' || fitsInWidth(candidate, maxWidth, style)) {
      current = candidate
      i++
    } else {
      lines.push(current)
      current = ''
    }
  }

  const wordsLeftOver = i < words.length
  if (lines.length < maxLines && current) {
    lines.push(current)
    current = ''
  }

  const truncated = forcedTruncation || wordsLeftOver || current !== ''
  if ((wordsLeftOver || current !== '') && lines.length > 0) {
    const lastIndex = lines.length - 1
    // Todo lo que no entró (la línea en curso y las palabras que ni se
    // llegaron a procesar) se suma a la última línea ANTES de ajustarla:
    // si no, `fitText` ve una línea que entra de sobra y no pone "…",
    // y el texto se cortaba en silencio.
    const rest = [current, ...words.slice(i)].filter(Boolean).join(' ')
    const { text: fitted } = fitText(rest ? `${lines[lastIndex]} ${rest}` : lines[lastIndex], maxWidth, style)
    lines[lastIndex] = fitted
  }

  return { lines, truncated }
}

/** Decide cómo ubicar los labels de un eje X dentro de `slotWidth`
 * puntos por columna: horizontal si entran, inclinados 45° si así
 * entran, o inclinados 45° con un `step` de salteo (siempre
 * conservando el primero y el último) si ni así entran. */
export function labelLayout(
  labels: string[],
  slotWidth: number,
  style: TextStyleSpec,
  opts?: { minGap?: number },
): { rotation: 0 | 45; step: number; reservedHeight: number; reservedLeft: number } {
  const minGap = opts?.minGap ?? 4
  const lineHeight = style.size * 1.2

  if (labels.length === 0) {
    return { rotation: 0, step: 1, reservedHeight: lineHeight, reservedLeft: 0 }
  }

  const maxWidth = Math.max(...labels.map((label) => textWidth(label, style)))

  if (maxWidth + minGap <= slotWidth) {
    return { rotation: 0, step: 1, reservedHeight: lineHeight, reservedLeft: 0 }
  }

  const diagonal = maxWidth * Math.SQRT1_2
  const reservedHeight = diagonal + style.size * Math.SQRT1_2 + minGap
  const reservedLeft = Math.max(0, diagonal / 2 - slotWidth / 2)

  if (diagonal + minGap <= slotWidth) {
    return { rotation: 45, step: 1, reservedHeight, reservedLeft }
  }

  let step = 1
  while (slotWidth * step < diagonal + minGap) step++

  return { rotation: 45, step, reservedHeight, reservedLeft }
}

/** Ancho de `text` con la familia que `fontFor` le va a dar al
 * dibujarlo: tabular si es un número, normal si no. */
export function textWidthFor(text: string, style: { size: number; weight: number }): number {
  return textWidth(text, { ...style, tabular: isNumericText(text) })
}

function greedyWrap(words: string[], maxWidth: number, style: TextStyleSpec): string[] {
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (current === '' || fitsInWidth(candidate, maxWidth, style)) current = candidate
    else {
      lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

/** Parte una palabra que no entra ni sola en `maxWidth` en pedazos que
 * sí entran, con un guion al final de cada pedazo menos el último. */
function hardSplit(word: string, maxWidth: number, style: TextStyleSpec): string[] {
  const chars = Array.from(word)
  const pieces: string[] = []
  let current = ''
  for (const ch of chars) {
    if (current !== '' && !fitsInWidth(`${current}${ch}-`, maxWidth, style)) {
      pieces.push(`${current}-`)
      current = ch
    } else current += ch
  }
  if (current) pieces.push(current)
  return pieces
}

/**
 * Envuelve `text` en renglones de `maxWidth` puntos SIN CORTARLO nunca
 * (a diferencia de `wrapText`, que trunca con "…" al llegar a
 * `maxLines`): primero intenta partir en hasta `maxLines` renglones al
 * tamaño pedido; si no entra, achica el cuerpo de a 0,25pt hasta
 * `minSize` (75% del pedido por defecto) buscando que entre en
 * `maxLines`; y si ni así, devuelve todos los renglones que hagan
 * falta (el contenedor crece) -- al tamaño pedido, o al más chico que
 * deje entrar cada palabra. Una palabra que no entra sola ni al
 * tamaño mínimo se parte en pedazos con guion. Devuelve el tamaño con
 * el que hay que dibujar los renglones.
 */
export function wrapLabel(
  text: string,
  maxWidth: number,
  style: TextStyleSpec,
  opts?: { maxLines?: number; minSize?: number },
): { lines: string[]; size: number } {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return { lines: [], size: style.size }

  const maxLines = opts?.maxLines ?? 2
  const minSize = Math.min(style.size, opts?.minSize ?? style.size * 0.75)

  let widest: number | undefined
  for (let size = style.size; size >= minSize - 1e-6; size -= 0.25) {
    const spec = { ...style, size }
    if (!words.every((w) => fitsInWidth(w, maxWidth, spec))) continue
    widest ??= size
    const lines = greedyWrap(words, maxWidth, spec)
    if (lines.length <= maxLines) return { lines, size }
  }

  // No hay tamaño que lo deje en `maxLines`: todos los renglones, al
  // mayor tamaño en el que cada palabra entra (o al mínimo, partiendo
  // las que no entren).
  const size = widest ?? minSize
  const spec = { ...style, size }
  const expanded = words.flatMap((w) => (fitsInWidth(w, maxWidth, spec) ? [w] : hardSplit(w, maxWidth, spec)))
  return { lines: greedyWrap(expanded, maxWidth, spec), size }
}
