import type { ReactNode } from 'react'
import { View, Text, Svg, Rect, StyleSheet } from '@react-pdf/renderer'
import { colors, fontFamily, weight } from './tokens.js'
import { BrandGradientDef } from './gradient.js'

const BAR_WIDTH = 2.4
const BAR_HEIGHT = 12

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 14, marginBottom: 7 },
  heading: { fontFamily, fontWeight: weight.bold, fontSize: 11.5, color: colors.navy },
})

/** H2 de sección (nunca queda solo al pie de una hoja: se pasa a la
 * siguiente si no hay lugar para ~48pt de contenido debajo), con la barrita vertical del degradé de marca del DTE
 * a la izquierda que distingue a los informes armados con este kit. */
export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <View style={styles.row} wrap={false} minPresenceAhead={48}>
      <Svg width={BAR_WIDTH} height={BAR_HEIGHT}>
        <BrandGradientDef id="sectionBarGrad" width={BAR_WIDTH} height={BAR_HEIGHT} />
        <Rect x={0} y={0} width={BAR_WIDTH} height={BAR_HEIGHT} rx={1.2} fill="url(#sectionBarGrad)" />
      </Svg>
      <Text style={styles.heading}>{children}</Text>
    </View>
  )
}
