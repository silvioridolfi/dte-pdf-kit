import { View, Svg, Rect, Text as PdfText } from '@react-pdf/renderer'
import { colors, contentWidth, fontFamily, mm, presentation, weight } from './tokens.js'
import { BrandGradientDef } from './gradient.js'
import { Text } from './Text.js'
import { wrapLabel } from './text-metrics.js'
import { fontFor } from './numbers.js'
import { LogoChip, displayValue, fitFontSize, logoChipSize, themeTokens, type LogoFit, type PresentationTheme, type PresentationVariant } from './presentation.js'
import { Motif, type PresentationMotif } from './motif.js'
import { IconBadge, type IconName } from './icons.js'

export type OpenerCard = {
  value: string | number
  label: string
  /** Línea chica de apoyo debajo del rótulo (hasta 2 líneas). */
  detail?: string
}

const MAX_CARDS = 6
const NUMBER_WIDTH = mm(26)
const BAND_PADDING_X = mm(7)
const BAND_PADDING_Y = mm(6)
/** Cuánto del alto de las tarjetas "se mete" bajo el degradé de la banda. */
const CARD_OVERLAP = mm(8)
const CARD_VALUE_SIZES = [presentation.displaySize.card, 20, 17, 14, 12]

/**
 * Apertura de sección: una banda de degradé con el número (`01`), el
 * título y una línea de descripción, y debajo de 3 a 5 tarjetas
 * blancas redondeadas con cifras grandes (valor, rótulo y `detail`).
 * Las tarjetas se montan sobre el borde de abajo de la banda. Es un
 * bloque que vive adentro de `PdfPage` (no a sangre): sigue en la
 * misma hoja con lo que venga después -- una tabla corta o un gráfico
 * -- sin forzar un corte. No parte en dos: si no entra entero en lo
 * que queda de la hoja pasa a la siguiente.
 *
 * `variant="light"`: sin banda de color (barra fina de degradé a la
 * izquierda, número y título en navy) y tarjetas con borde -- para
 * imprimir con menos tinta. Más de 6 tarjetas se ignoran; con 0 queda
 * solo la banda.
 */
export function SectionOpener({
  numero,
  titulo,
  descripcion,
  cards,
  logo,
  logoFit = 'square',
  icon,
  theme = 'brand',
  motif,
  variant = 'gradient',
  orientation = 'landscape',
}: {
  numero: string | number
  titulo: string
  descripcion?: string
  cards: OpenerCard[]
  /** Logo de un programa (data URL o ruta): ficha blanca a la derecha de la banda. */
  logo?: string
  /** `"wide"` para logos tipo banner (ficha de hasta 70 x 14 mm). */
  logoFit?: LogoFit
  /** Ícono de la sección (ver `IconName`), en un círculo a la derecha de la banda. */
  icon?: IconName
  theme?: PresentationTheme
  /** Motivo de la banda: por defecto ninguno en `brand`, `dots` en `tech`. */
  motif?: PresentationMotif
  variant?: PresentationVariant
  orientation?: 'portrait' | 'landscape'
}) {
  const light = variant === 'light'
  const cw = contentWidth(orientation)
  const shown = cards.slice(0, MAX_CARDS)
  const n = shown.length

  const t = themeTokens(theme)
  const chip = logoChipSize(logoFit, cw * 0.34)
  const ICON_SIZE = 34
  const textWidth = cw - 2 * BAND_PADDING_X - NUMBER_WIDTH - 16 - (logo ? chip.width + 16 : 0) - (icon ? ICON_SIZE + 16 : 0)
  const titleFit = wrapLabel(titulo, textWidth, { size: presentation.displaySize.sectionTitle, weight: weight.extraBold }, { maxLines: 2, minSize: 13 })
  const descFit = descripcion
    ? wrapLabel(descripcion, textWidth, { size: 9.5, weight: weight.regular }, { maxLines: 2, minSize: 7.5 })
    : { lines: [] as string[], size: 9.5 }
  const titleLines = titleFit.lines
  const descLines = descFit.lines
  const textHeight = titleLines.length * titleFit.size * 1.15 + (descLines.length > 0 ? 4 + descLines.length * descFit.size * 1.3 : 0)
  const bandHeight = Math.max(mm(24), 2 * BAND_PADDING_Y + textHeight)
  const chipHeight = Math.min(chip.maxHeight, bandHeight - mm(8))
  const bgHeight = bandHeight + (n > 0 ? CARD_OVERLAP : 0)

  const cardWidth = n > 0 ? (cw - presentation.cardGap * (n - 1)) / n : 0
  const cardInner = cardWidth - 2 * presentation.cardPadding - 1.5

  const numeroText = /^\d$/.test(displayValue(numero)) ? `0${displayValue(numero)}` : displayValue(numero)
  const onColor = !light

  return (
    <View wrap={false} style={{ position: 'relative', width: cw, marginBottom: 8 }}>
      {onColor && (
        <Svg width={cw} height={bgHeight} style={{ position: 'absolute', top: 0, left: 0 }}>
          <BrandGradientDef id="sectionOpenerBg" width={cw} height={bgHeight} stops={t.gradient} />
          <Rect x={0} y={0} width={cw} height={bgHeight} rx={presentation.cardRadius} fill="url(#sectionOpenerBg)" />
          <Motif motif={motif ?? (theme === 'tech' ? 'dots' : 'none')} width={cw} height={bandHeight} />
        </Svg>
      )}

      <View
        style={{
          height: bandHeight,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: light ? 0 : BAND_PADDING_X,
        }}
      >
        {light && (
          <Svg width={3} height={bandHeight * 0.7} style={{ marginRight: 10 }}>
            <BrandGradientDef id="sectionOpenerBar" width={3} height={bandHeight * 0.7} stops={t.gradient} />
            <Rect x={0} y={0} width={3} height={bandHeight * 0.7} rx={1.5} fill="url(#sectionOpenerBar)" />
          </Svg>
        )}
        <PdfText
          style={{
            width: light ? NUMBER_WIDTH - 10 : NUMBER_WIDTH,
            fontFamily: fontFor(numeroText),
            fontWeight: weight.extraBold,
            fontSize: presentation.displaySize.sectionNumber,
            color: light ? t.numberOnWhite : colors.white,
          }}
        >
          {numeroText}
        </PdfText>
        <View style={{ width: light ? textWidth + 10 : textWidth, marginLeft: 16 }}>
          <Text
            style={{
              fontFamily,
              fontWeight: weight.extraBold,
              fontSize: titleFit.size,
              lineHeight: 1.15,
              color: light ? colors.navy : colors.white,
            }}
          >
            {titleLines.join('\n')}
          </Text>
          {descLines.length > 0 && (
            <View style={{ marginTop: 4 }}>
              <Text
                style={{
                  fontFamily,
                  fontWeight: weight.regular,
                  fontSize: descFit.size,
                  lineHeight: 1.3,
                  color: light ? colors.textSecondary : t.subOnDark,
                }}
              >
                {descLines.join('\n')}
              </Text>
            </View>
          )}
        </View>
        {(icon || logo) && (
          <View style={{ marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            {icon && <IconBadge name={icon} size={ICON_SIZE} color={light ? colors.navy : theme === 'tech' ? colors.techNight : colors.navy} background={light ? colors.distritoBg : colors.white} />}
            {logo && <LogoChip src={logo} height={chipHeight} fit={logoFit} width={chip.width} />}
          </View>
        )}
      </View>

      {n > 0 && (
        <View style={{ flexDirection: 'row', gap: presentation.cardGap, marginTop: light ? 6 : 0 }}>
          {shown.map((card, i) => {
            const value = displayValue(card.value)
            const size = fitFontSize(value, cardInner, CARD_VALUE_SIZES, weight.extraBold)
            const labelFit = wrapLabel(card.label, cardInner, { size: 8, weight: weight.medium }, { maxLines: 2, minSize: 6.5 })
            const detailFit = card.detail
              ? wrapLabel(card.detail, cardInner, { size: 7, weight: weight.medium }, { maxLines: 2, minSize: 5.5 })
              : { lines: [] as string[], size: 7 }
            const labelLines = labelFit.lines
            const detailLines = detailFit.lines
            return (
              <View
                key={i}
                style={{
                  width: cardWidth,
                  backgroundColor: colors.white,
                  borderWidth: 0.75,
                  borderColor: colors.border,
                  borderRadius: presentation.cardRadius,
                  padding: presentation.cardPadding,
                }}
              >
                <PdfText style={{ fontFamily: fontFor(value), fontWeight: weight.extraBold, fontSize: size, lineHeight: 1.1, color: colors.navy }}>{value}</PdfText>
                <View style={{ width: 16, height: 2, borderRadius: 1, backgroundColor: colors.magenta, marginTop: 4, marginBottom: 4 }} />
                <Text style={{ fontFamily, fontWeight: weight.medium, fontSize: labelFit.size, lineHeight: 1.2, color: colors.text }}>{labelLines.join('\n')}</Text>
                {detailLines.length > 0 && (
                  <View style={{ marginTop: 3 }}>
                    <Text style={{ fontFamily, fontWeight: weight.medium, fontSize: detailFit.size, lineHeight: 1.2, color: colors.textMuted }}>
                      {detailLines.join('\n')}
                    </Text>
                  </View>
                )}
              </View>
            )
          })}
        </View>
      )}
    </View>
  )
}
