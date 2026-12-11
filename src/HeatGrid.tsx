import { View } from '@react-pdf/renderer'
import { colors, weight } from './tokens.js'
import { toSafeChartNumber } from './numbers.js'
import { textWidthFor, wrapLabel } from './text-metrics.js'
import { Text } from './Text.js'
import { heatColor, readableOn } from './chart-shapes.js'
import {
  DEFAULT_EMPTY_TEXT,
  formatChartValue,
  resolveChartWidth,
  useChartCardWidth,
  useOrientation,
  type ChartOrientation,
  type ChartSize,
} from './chart-common.js'

/**
 * Matriz de calor: filas × columnas, cada celda con su valor impreso
 * (nunca depende solo del color) sobre un fondo cuya intensidad crece
 * con el valor; el texto cambia entre navy y blanco según el contraste.
 * `null` en `values` deja la celda vacía ("sin dato"). Los rótulos de
 * fila y columna envuelven, nunca se cortan con "…".
 */
export function HeatGrid({
  rows,
  columns,
  values,
  width,
  orientation,
  size,
  color = colors.navy,
  cellHeight = 20,
  format,
  emptyText = DEFAULT_EMPTY_TEXT,
}: {
  rows: string[]
  columns: string[]
  /** `values[fila][columna]`; `null`/`undefined` = sin dato. */
  values: (number | null | undefined)[][]
  width?: number
  orientation?: ChartOrientation
  size?: ChartSize
  /** Color de la intensidad máxima. */
  color?: string
  cellHeight?: number
  format?: (n: number) => string
  emptyText?: string
}) {
  const cardWidth = useChartCardWidth()
  const resolvedOrientation = useOrientation(orientation)
  const total = resolveChartWidth({ width, orientation: resolvedOrientation, size }, cardWidth)

  const cells = rows.map((_, r) => columns.map((_, c) => (values[r]?.[c] == null ? null : toSafeChartNumber(values[r][c]))))
  const flat = cells.flat().filter((v): v is number => v !== null)
  if (rows.length === 0 || columns.length === 0 || flat.length === 0) {
    return <Text style={{ fontSize: 8, color: colors.textMuted }}>{emptyText}</Text>
  }

  const min = Math.min(...flat)
  const max = Math.max(...flat)
  const rowLabelWidth = Math.min(
    130,
    Math.max(48, ...rows.map((r) => Math.min(130, textWidthFor(r, { size: 7.5, weight: weight.regular }) + 8))),
  )
  const cellWidth = (total - rowLabelWidth) / columns.length
  const text = (n: number) => formatChartValue(n, flat, format)

  return (
    <View style={{ width: total }}>
      <View style={{ flexDirection: 'row', marginBottom: 3 }} wrap={false}>
        <View style={{ width: rowLabelWidth }} />
        {columns.map((c, i) => {
          const fit = wrapLabel(c, cellWidth - 3, { size: 7, weight: weight.medium }, { maxLines: 2, minSize: 5.5 })
          return (
            <View key={i} style={{ width: cellWidth, alignItems: 'center' }}>
              <Text style={{ fontSize: fit.size, fontWeight: weight.medium, color: colors.textSecondary, textAlign: 'center' }}>{fit.lines.join('\n')}</Text>
            </View>
          )
        })}
      </View>
      {rows.map((row, r) => {
        const fit = wrapLabel(row, rowLabelWidth - 6, { size: 7.5, weight: weight.regular }, { maxLines: 2, minSize: 6 })
        return (
          <View key={r} style={{ flexDirection: 'row', marginBottom: 2 }} wrap={false}>
            <View style={{ width: rowLabelWidth, minHeight: cellHeight, justifyContent: 'center', paddingRight: 6 }}>
              <Text style={{ fontSize: fit.size, color: colors.text }}>{fit.lines.join('\n')}</Text>
            </View>
            {cells[r].map((v, c) => {
              const bg = v === null ? colors.trackBg : heatColor(color, max === min ? 1 : (v - min) / (max - min))
              return (
                <View key={c} style={{ width: cellWidth, minHeight: cellHeight, justifyContent: 'center', alignItems: 'center', backgroundColor: bg, borderWidth: 1, borderColor: colors.white, borderRadius: 2 }}>
                  <Text style={{ fontSize: 7.5, fontWeight: weight.semiBold, color: v === null ? colors.textMuted : readableOn(bg) }}>{v === null ? '–' : text(v)}</Text>
                </View>
              )
            })}
          </View>
        )
      })}
    </View>
  )
}
