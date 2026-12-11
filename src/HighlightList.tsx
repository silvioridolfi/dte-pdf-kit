import { View, Text as PdfText } from '@react-pdf/renderer'
import { colors, contentWidth, fontFamily, weight } from './tokens.js'
import { Text } from './Text.js'
import { IconBadge, type IconName } from './icons.js'
import { wrapLabel } from './text-metrics.js'
import { displayValue, fitFontSize } from './presentation.js'
import { useOrientation } from './chart-common.js'
import { fontFor } from './numbers.js'

export type HighlightItem = {
  /** La frase corta. */
  text: string
  /** Número grande a la izquierda (opcional): `42` o `"1.861"`. */
  number?: string | number
  /** Ícono del set del kit (opcional). */
  icon?: IconName
}

const MAX_ITEMS = 6
const ICON_SIZE = 30
const GAP = 14

/**
 * "Lo más destacado": de 3 a 5 frases cortas (hasta 6), cada una con un
 * número grande opcional a la izquierda y un ícono del set del kit --
 * reemplaza al párrafo corrido de un resumen. Las columnas de número e
 * ícono se alinean entre filas. Las frases nunca se cortan con "…": parten
 * en los renglones que hagan falta o achican el cuerpo. Va adentro de un
 * `PdfPage`; cada fila es indivisible.
 */
export function HighlightList({
  items,
  orientation: orientationProp,
}: {
  items: HighlightItem[]
  orientation?: 'portrait' | 'landscape'
}) {
  const orientation = useOrientation(orientationProp)
  const shown = items.slice(0, MAX_ITEMS)
  if (shown.length === 0) return null

  const cw = contentWidth(orientation)
  const hasNumbers = shown.some((i) => i.number !== undefined && i.number !== '')
  const hasIcons = shown.some((i) => i.icon)
  const numberWidth = hasNumbers ? Math.min(cw * 0.22, 118) : 0
  const iconWidth = hasIcons ? ICON_SIZE : 0
  const padding = 10
  const textWidth = cw - 2 * padding - numberWidth - iconWidth - GAP * ((hasNumbers ? 1 : 0) + (hasIcons ? 1 : 0))

  return (
    <View style={{ width: cw, borderWidth: 0.75, borderColor: colors.border, borderRadius: 8, backgroundColor: colors.cardBg, marginBottom: 8 }}>
      {shown.map((item, i) => {
        const number = item.number === undefined ? '' : displayValue(item.number)
        const fit = wrapLabel(item.text, textWidth, { size: 11, weight: weight.medium }, { maxLines: 3, minSize: 8.5 })
        return (
          <View
            key={i}
            wrap={false}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 8,
              paddingHorizontal: padding,
              gap: GAP,
              borderTopWidth: i === 0 ? 0 : 0.75,
              borderTopColor: colors.border,
            }}
          >
            {hasNumbers && (
              <View style={{ width: numberWidth }}>
                {number !== '' && (
                  <PdfText
                    style={{
                      fontFamily: fontFor(number),
                      fontWeight: weight.extraBold,
                      fontSize: fitFontSize(number, numberWidth, [26, 22, 18, 15, 12], weight.extraBold),
                      color: i % 2 === 0 ? colors.navy : colors.magenta,
                    }}
                  >
                    {number}
                  </PdfText>
                )}
              </View>
            )}
            {hasIcons && <View style={{ width: iconWidth }}>{item.icon && <IconBadge name={item.icon} size={ICON_SIZE} />}</View>}
            <View style={{ width: textWidth }}>
              <Text style={{ fontFamily, fontWeight: weight.medium, fontSize: fit.size, lineHeight: 1.3, color: colors.text }}>
                {fit.lines.join('\n')}
              </Text>
            </View>
          </View>
        )
      })}
    </View>
  )
}
