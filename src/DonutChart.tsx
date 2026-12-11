import { View, Svg, Path } from '@react-pdf/renderer'
import { chartColor, chartContour, chartNeedsContour, colors, fontFamily, weight } from './tokens.js'
import { formatNumber, formatPercent, toSafeChartNumber } from './numbers.js'
import { textWidthFor, wrapLabel } from './text-metrics.js'
import { Text } from './Text.js'
import { ringSectorPath } from './chart-shapes.js'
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

export type DonutSlice = { label: string; value: number; color?: string }

/**
 * Dona con leyenda al costado: cada porción lleva su rótulo (envuelve,
 * nunca "…"), su valor y su porcentaje -- ninguna porción depende solo
 * del color. En el centro, el total (o `centerValue`/`centerLabel`).
 * Los segmentos de bajo contraste llevan el contorno de `chartContour`.
 */
export function DonutChart({
  slices,
  width,
  orientation,
  size,
  centerValue,
  centerLabel,
  format,
  emptyText = DEFAULT_EMPTY_TEXT,
}: {
  slices: DonutSlice[]
  width?: number
  orientation?: ChartOrientation
  size?: ChartSize
  /** Texto grande del centro -- por defecto, la suma de los valores. */
  centerValue?: string
  centerLabel?: string
  format?: (n: number) => string
  emptyText?: string
}) {
  const cardWidth = useChartCardWidth()
  const resolvedOrientation = useOrientation(orientation)
  const total = resolveChartWidth({ width, orientation: resolvedOrientation, size }, cardWidth)

  const items = slices.map((s, i) => ({ ...s, value: Math.max(0, toSafeChartNumber(s.value)), color: s.color ?? chartColor(i) }))
  const values = items.map((s) => s.value)
  if (isChartEmpty(values)) return <Text style={{ fontSize: 8, color: colors.textMuted }}>{emptyText}</Text>

  const sum = values.reduce((a, b) => a + b, 0)
  const diameter = Math.max(64, Math.min(116, total * 0.4))
  const r = diameter / 2
  const thickness = Math.max(12, diameter * 0.2)
  const legendWidth = total - diameter - 16

  let acc = 0
  const arcs = items
    .filter((s) => s.value > 0)
    .map((s) => {
      const a0 = acc / sum
      acc += s.value
      return { s, a0, a1: acc / sum }
    })

  const display = items.map((s) => formatChartValue(s.value, values, format))
  const valueStyle = { size: 8, weight: weight.bold }
  const pct = items.map((s) => formatPercent((s.value / sum) * 100, { maxDecimals: 0 }))
  const valueColWidth = Math.max(...display.map((d, i) => textWidthFor(`${d}${pct[i]}`, valueStyle) + 6)) + 4
  const labelWidth = Math.max(40, legendWidth - 12 - valueColWidth)
  const centerText = centerValue ?? formatNumber(sum, values.every((v) => Number.isInteger(v)) ? { maxDecimals: 0 } : undefined)
  const centerSize = Math.min(15, Math.max(9, (diameter - 2 * thickness - 6) / Math.max(2.4, centerText.length * 0.62)))

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', width: total }} wrap={false}>
      <View style={{ width: diameter, height: diameter }}>
        <Svg width={diameter} height={diameter}>
          {arcs.map(({ s, a0, a1 }, i) => {
            const stroke = chartNeedsContour(s.color) ? chartContour(s.color) : undefined
            return (
              <Path
                key={i}
                d={ringSectorPath(r, r, r, r - thickness, a0, a1)}
                fill={s.color}
                stroke={stroke ?? colors.white}
                strokeWidth={stroke ? 0.5 : 1}
              />
            )
          })}
        </Svg>
        <View style={{ position: 'absolute', top: 0, left: 0, width: diameter, height: diameter, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontWeight: weight.extraBold, fontSize: centerSize, color: colors.navy }}>{centerText}</Text>
          {centerLabel ? <Text style={{ fontSize: 6.5, color: colors.textSecondary }}>{centerLabel}</Text> : null}
        </View>
      </View>
      <View style={{ marginLeft: 16, width: legendWidth }}>
        {items.map((s, i) => {
          const fit = wrapLabel(s.label, labelWidth, { size: 8, weight: weight.regular }, { maxLines: 2, minSize: 6.5 })
          const stroke = chartNeedsContour(s.color) ? chartContour(s.color) : s.color
          return (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: i < items.length - 1 ? 5 : 0 }} wrap={false}>
              <View style={{ width: 8, height: 8, marginTop: 1, marginRight: 4, borderRadius: 2, backgroundColor: s.color, borderWidth: 0.5, borderColor: stroke }} />
              <View style={{ width: labelWidth }}>
                <Text style={{ fontSize: fit.size, color: colors.text }}>{fit.lines.join('\n')}</Text>
              </View>
              <View style={{ width: valueColWidth, flexDirection: 'row', justifyContent: 'flex-end' }}>
                <Text style={{ fontFamily, fontSize: 8, fontWeight: weight.bold, color: colors.navy }}>{display[i]}</Text>
                <Text style={{ fontSize: 8, color: colors.textSecondary, marginLeft: 6 }}>{pct[i]}</Text>
              </View>
            </View>
          )
        })}
      </View>
    </View>
  )
}
