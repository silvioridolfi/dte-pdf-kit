import { View, Svg, G, Rect, Circle, Text as PdfText } from '@react-pdf/renderer'
import { colors, contentWidth, fontFamily, weight } from './tokens.js'
import { displayValue, fitFontSize } from './presentation.js'
import { toSafeNumber } from './numbers.js'
import { wrapLabel } from './text-metrics.js'
import { fontFor } from './numbers.js'

export type TimelinePoint = { label: string; value: number }

const CHART_HEIGHT = 52
const BASELINE_Y = CHART_HEIGHT - 7
const MAX_BAR = CHART_HEIGHT - 20

/**
 * Tira horizontal "mes a mes": una columna por punto (pensada para 12
 * meses), con la cantidad arriba, una barra proporcional sobre una
 * línea de tiempo con un punto por mes, y el rótulo abajo. El mayor
 * valor se resalta en magenta. Alternativa liviana al `ColumnChart`
 * apilado para un resumen. Valores no numéricos o negativos cuentan
 * como 0; sin datos no renderiza nada. Va adentro de `PdfPage`.
 */
export function Timeline({
  data,
  showBars = true,
  orientation = 'landscape',
}: {
  data: TimelinePoint[]
  showBars?: boolean
  orientation?: 'portrait' | 'landscape'
}) {
  if (data.length === 0) return null

  const cw = contentWidth(orientation)
  const n = data.length
  const colWidth = cw / n
  const values = data.map((d) => Math.max(0, toSafeNumber(d.value)))
  const max = Math.max(...values)
  const maxIndex = max > 0 ? values.indexOf(max) : -1
  const barWidth = Math.min(colWidth * 0.5, 20)

  return (
    <View wrap={false} style={{ width: cw, marginBottom: 8 }}>
      <View style={{ flexDirection: 'row' }}>
        {values.map((v, i) => {
          const text = displayValue(v)
          return (
            <View key={i} style={{ width: colWidth, alignItems: 'center' }}>
              <PdfText
                style={{
                  fontFamily: fontFor(text),
                  fontWeight: i === maxIndex ? weight.extraBold : weight.bold,
                  fontSize: fitFontSize(text, colWidth - 2, [12, 10, 8.5, 7], weight.bold),
                  color: i === maxIndex ? colors.magenta : v === 0 ? colors.textMuted : colors.navy,
                }}
              >
                {text}
              </PdfText>
            </View>
          )
        })}
      </View>

      <Svg width={cw} height={CHART_HEIGHT}>
        <Rect x={0} y={BASELINE_Y - 1} width={cw} height={2} rx={1} fill={colors.trackBg} />
        {values.map((v, i) => {
          const cx = colWidth * i + colWidth / 2
          const barHeight = max > 0 ? (v / max) * MAX_BAR : 0
          const highlight = i === maxIndex
          return (
            <G key={i}>
              {showBars && barHeight > 0 && (
                <Rect
                  x={cx - barWidth / 2}
                  y={BASELINE_Y - 6 - barHeight}
                  width={barWidth}
                  height={barHeight}
                  rx={2}
                  fill={highlight ? colors.magenta : colors.navy}
                  fillOpacity={highlight ? 1 : 0.85}
                />
              )}
              <Circle cx={cx} cy={BASELINE_Y} r={3.5} fill={highlight ? colors.magenta : colors.navy} />
            </G>
          )
        })}
      </Svg>

      <View style={{ flexDirection: 'row' }}>
        {data.map((d, i) => {
          const fit = wrapLabel(d.label || ' ', colWidth - 2, { size: 7, weight: weight.medium }, { maxLines: 1, minSize: 5 })
          const label = fit.lines.join('\n')
          return (
            <View key={i} style={{ width: colWidth, alignItems: 'center' }}>
              <PdfText style={{ fontFamily, fontWeight: weight.medium, fontSize: fit.size, color: colors.textSecondary, textAlign: 'center' }}>
                {label}
              </PdfText>
            </View>
          )
        })}
      </View>
    </View>
  )
}
