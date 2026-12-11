import { View, Svg, Path, Circle, Rect } from '@react-pdf/renderer'
import { colors } from './tokens.js'

/** Set mínimo de íconos del kit (línea, 24x24): se dibujan como formas
 * -- Encode Sans no trae glifos de íconos y caer a otra fuente rompería
 * "solo Encode Sans". */
export type IconName = 'chart' | 'calendar' | 'place' | 'people' | 'gear'
export const ICON_NAMES: readonly IconName[] = ['chart', 'calendar', 'place', 'people', 'gear']

// Rueda dentada de 8 dientes, calculada: el flanco de cada diente va del
// radio interior al exterior en unos pocos grados.
function gearPath(): string {
  const cx = 12
  const cy = 12
  const pts: string[] = []
  for (let k = 0; k < 8; k++) {
    const base = k * 45
    for (const [da, r] of [[-14, 6.6], [-8, 9.6], [8, 9.6], [14, 6.6]] as const) {
      const a = ((base + da) * Math.PI) / 180
      pts.push(`${(cx + r * Math.sin(a)).toFixed(2)} ${(cy - r * Math.cos(a)).toFixed(2)}`)
    }
  }
  return `M${pts.join(' L')} Z`
}
const GEAR = gearPath()

/** Ícono de línea de `size` pt en el color pedido. */
export function Icon({ name, size = 16, color = colors.navy }: { name: IconName; size?: number; color?: string }) {
  const stroke = { stroke: color, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'chart' && (
        <>
          <Path d="M3 21 H21" {...stroke} />
          <Rect x={5} y={12} width={3.6} height={7} rx={0.8} {...stroke} />
          <Rect x={10.2} y={5} width={3.6} height={14} rx={0.8} {...stroke} />
          <Rect x={15.4} y={9} width={3.6} height={10} rx={0.8} {...stroke} />
        </>
      )}
      {name === 'calendar' && (
        <>
          <Rect x={3.5} y={5} width={17} height={15.5} rx={2.2} {...stroke} />
          <Path d="M3.5 10 H20.5 M8 3 V7 M16 3 V7" {...stroke} />
          <Circle cx={8.5} cy={14.5} r={0.6} {...stroke} />
          <Circle cx={12} cy={14.5} r={0.6} {...stroke} />
          <Circle cx={15.5} cy={14.5} r={0.6} {...stroke} />
        </>
      )}
      {name === 'place' && (
        <>
          <Path d="M12 21.5 C12 21.5 5 15 5 9.6 A7 7 0 0 1 19 9.6 C19 15 12 21.5 12 21.5 Z" {...stroke} />
          <Circle cx={12} cy={9.6} r={2.6} {...stroke} />
        </>
      )}
      {name === 'people' && (
        <>
          <Circle cx={9} cy={8} r={3.2} {...stroke} />
          <Path d="M3 20 C3 16.4 5.6 14.4 9 14.4 C12.4 14.4 15 16.4 15 20" {...stroke} />
          <Circle cx={17} cy={9} r={2.5} {...stroke} />
          <Path d="M16.4 14.5 C19.2 14.5 21 16.2 21 19.2" {...stroke} />
        </>
      )}
      {name === 'gear' && (
        <>
          <Path d={GEAR} {...stroke} />
          <Circle cx={12} cy={12} r={2.8} {...stroke} />
        </>
      )}
    </Svg>
  )
}

/** Ícono dentro de un círculo de color (para listas y aperturas). */
export function IconBadge({
  name,
  size = 28,
  color = colors.navy,
  background = colors.distritoBg,
}: {
  name: IconName
  size?: number
  color?: string
  background?: string
}) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: background, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={size * 0.58} color={color} />
    </View>
  )
}
