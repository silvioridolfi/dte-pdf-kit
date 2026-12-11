import { View, Svg, Path } from '@react-pdf/renderer'
import { colors, weight } from './tokens.js'
import { formatPercent, toSafeNumber } from './numbers.js'
import { wrapLabel } from './text-metrics.js'
import { Text } from './Text.js'
import { ringSectorPath } from './chart-shapes.js'

/**
 * Anillo de avance: `value` sobre `max` (default 100), con el
 * porcentaje impreso en el centro y un rótulo opcional debajo (envuelve,
 * nunca "…"). Valores fuera de rango se acotan a 0–100 %.
 */
export function ProgressRing({
  value,
  max = 100,
  label,
  size = 76,
  color = colors.magenta,
}: {
  value: number
  max?: number
  label?: string
  size?: number
  color?: string
}) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, toSafeNumber(value) / max)) : 0
  const r = size / 2
  const thickness = Math.max(5, size * 0.13)
  const text = formatPercent(ratio * 100, { maxDecimals: 0 })
  const fit = label ? wrapLabel(label, size + 20, { size: 8, weight: weight.medium }, { maxLines: 2, minSize: 6.5 }) : null

  return (
    <View style={{ width: size + 20, alignItems: 'center' }} wrap={false}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <Path d={ringSectorPath(r, r, r, r - thickness, 0, 1)} fill={colors.trackBg} />
          {ratio > 0 && <Path d={ringSectorPath(r, r, r, r - thickness, 0, ratio)} fill={color} />}
        </Svg>
        <View style={{ position: 'absolute', top: 0, left: 0, width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: Math.min(size * 0.2, ((size - 2 * thickness) - 6) / Math.max(2.4, text.length * 0.62)), fontWeight: weight.extraBold, color: colors.navy }}>{text}</Text>
        </View>
      </View>
      {fit && <Text style={{ fontSize: fit.size, fontWeight: weight.medium, color: colors.textSecondary, textAlign: 'center', marginTop: 4 }}>{fit.lines.join('\n')}</Text>}
    </View>
  )
}
