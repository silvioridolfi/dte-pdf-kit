import { Svg, Path, Circle } from '@react-pdf/renderer'
import { colors } from './tokens.js'
import { toSafeNumber } from './numbers.js'

/**
 * Línea mínima sin ejes (una "sparkline"): la serie normalizada entre
 * su mínimo y su máximo, con un punto en el último valor. Con menos de
 * 2 valores no dibuja nada; con todos los valores iguales, una línea
 * horizontal al medio. Valores no numéricos cuentan como 0.
 */
export function Sparkline({
  values,
  width,
  height,
  color = colors.navy,
}: {
  values: number[]
  width: number
  height: number
  color?: string
}) {
  if (values.length < 2 || width <= 0 || height <= 0) return null

  const safe = values.map((v) => toSafeNumber(v))
  const min = Math.min(...safe)
  const max = Math.max(...safe)
  const pad = 2.5
  const innerW = width - 2 * pad
  const innerH = height - 2 * pad
  const points = safe.map((v, i) => ({
    x: pad + (innerW * i) / (safe.length - 1),
    y: max === min ? height / 2 : pad + innerH * (1 - (v - min) / (max - min)),
  }))
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ')
  const last = points[points.length - 1]

  return (
    <Svg width={width} height={height}>
      <Path d={d} stroke={color} strokeWidth={1.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={last.x} cy={last.y} r={1.9} fill={color} />
    </Svg>
  )
}
