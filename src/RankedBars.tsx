import { View } from '@react-pdf/renderer'
import { colors, weight } from './tokens.js'
import { toSafeChartNumber } from './numbers.js'
import { textWidthFor, wrapLabel } from './text-metrics.js'
import { Text } from './Text.js'
import {
  DEFAULT_EMPTY_TEXT,
  formatChartValue,
  isChartEmpty,
  resolveChartWidth,
  useChartCardWidth,
  useOrientation,
  type ChartOrientation,
  type ChartSize,
} from './chart-common.js'

export type RankedBarItem = { label: string; value: number; detail?: string }

/**
 * Ranking: posición, rótulo (envuelve hasta 2 renglones, nunca "…"),
 * barra y valor, ordenado de mayor a menor. La primera fila va en
 * magenta y el resto en navy, así el "primero" se lee sin leyenda.
 * Es la alternativa de lectura rápida a un mapa: un top de distritos,
 * escuelas, etc.
 */
export function RankedBars({
  items,
  maxItems,
  width,
  orientation,
  size,
  format,
  highlightFirst = true,
  emptyText = DEFAULT_EMPTY_TEXT,
}: {
  items: RankedBarItem[]
  /** Muestra solo las primeras `maxItems` (después de ordenar). */
  maxItems?: number
  width?: number
  orientation?: ChartOrientation
  size?: ChartSize
  format?: (n: number) => string
  highlightFirst?: boolean
  emptyText?: string
}) {
  const cardWidth = useChartCardWidth()
  const resolvedOrientation = useOrientation(orientation)
  const total = resolveChartWidth({ width, orientation: resolvedOrientation, size }, cardWidth)

  const safe = items.map((it, i) => ({ ...it, value: toSafeChartNumber(it.value), i }))
  const allValues = safe.map((s) => s.value)
  if (isChartEmpty(allValues)) return <Text style={{ fontSize: 8, color: colors.textMuted }}>{emptyText}</Text>

  const sorted = [...safe].sort((a, b) => b.value - a.value || a.i - b.i)
  const shown = maxItems && maxItems > 0 ? sorted.slice(0, maxItems) : sorted
  const max = Math.max(1, ...shown.map((s) => s.value))
  const display = shown.map((s) => formatChartValue(s.value, allValues, format))

  const rankWidth = Math.max(12, textWidthFor(String(shown.length), { size: 8, weight: weight.bold }) + 6)
  const valueWidth = Math.max(...display.map((d) => textWidthFor(d, { size: 8, weight: weight.bold }))) + 6
  const labelWidth = Math.min(150, Math.max(70, (total - rankWidth - valueWidth) * 0.38))
  const barWidth = total - rankWidth - valueWidth - labelWidth - 6

  return (
    <View style={{ width: total }}>
      {shown.map((s, i) => {
        const fit = wrapLabel(s.label, labelWidth - 4, { size: 8, weight: weight.regular }, { maxLines: 2, minSize: 6.5 })
        const color = i === 0 && highlightFirst ? colors.magenta : colors.navy
        const w = Math.max(2, (s.value / max) * barWidth)
        return (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: i < shown.length - 1 ? 6 : 0 }} wrap={false}>
            <View style={{ width: rankWidth }}>
              <Text style={{ fontSize: 8, fontWeight: weight.bold, color: i === 0 && highlightFirst ? colors.magenta : colors.textSecondary }}>{String(i + 1)}</Text>
            </View>
            <View style={{ width: labelWidth }}>
              <Text style={{ fontSize: fit.size, color: colors.text }}>{fit.lines.join('\n')}</Text>
              {s.detail ? <Text style={{ fontSize: 6.5, color: colors.textSecondary }}>{s.detail}</Text> : null}
            </View>
            <View style={{ width: barWidth, height: 10, borderRadius: 3, backgroundColor: colors.trackBg, marginRight: 6 }}>
              <View style={{ width: w, height: 10, borderRadius: 3, backgroundColor: color }} />
            </View>
            <View style={{ width: valueWidth - 6, flexDirection: 'row', justifyContent: 'flex-end' }}>
              <Text style={{ fontSize: 8, fontWeight: weight.bold, color: colors.navy }}>{display[i]}</Text>
            </View>
          </View>
        )
      })}
    </View>
  )
}
