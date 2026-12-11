import { View } from '@react-pdf/renderer'
import { colors, fontFamily, weight } from './tokens.js'
import { Text } from './Text.js'
import { halfChartWidth, useOrientation, type ChartOrientation, type ChartSize } from './chart-common.js'

const ACCENT = { navy: colors.navy, magenta: colors.magenta, teal: colors.teal } as const

/**
 * Nota de lectura: una frase en cuerpo secundario con un filete de
 * color a la izquierda, para poner debajo de un gráfico que de otro
 * modo queda sin explicación ("El 62 % de las acciones se concentra en
 * tres distritos"). `size="half"` la ajusta al ancho de un `ChartCard`
 * mitad. Dentro de un `ChartCard` se pasa con su prop `insight`.
 * No se parte entre hojas ni corta el texto.
 */
export function Insight({
  children,
  accent = 'magenta',
  size,
  orientation,
  inCard = false,
}: {
  children: string
  accent?: keyof typeof ACCENT
  size?: ChartSize
  orientation?: ChartOrientation
  /** Uso interno de `ChartCard`: sin margen inferior. */
  inCard?: boolean
}) {
  const resolved = useOrientation(orientation)
  const width = size === 'half' ? halfChartWidth(resolved) : undefined
  return (
    <View
      wrap={false}
      style={{ flexDirection: 'row', width, marginTop: inCard ? 8 : 4, marginBottom: inCard ? 0 : 8 }}
    >
      <View style={{ width: 2.4, borderRadius: 1.2, backgroundColor: ACCENT[accent], marginRight: 7 }} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily, fontWeight: weight.medium, fontSize: 8.5, lineHeight: 1.35, color: colors.textSecondary }}>{children}</Text>
      </View>
    </View>
  )
}
