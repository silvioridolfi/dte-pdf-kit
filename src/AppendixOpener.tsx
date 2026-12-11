import { View, Svg, Rect, Text as PdfText } from '@react-pdf/renderer'
import { colors, contentWidth, fontFamily, mm, weight } from './tokens.js'
import { BrandGradientDef } from './gradient.js'
import { Text } from './Text.js'
import { wrapLabel } from './text-metrics.js'
import { fontFor } from './numbers.js'
import { LogoChip, displayValue, logoChipSize, themeTokens, type LogoFit, type PresentationTheme } from './presentation.js'

/**
 * Apertura de anexo: más sobria que `SectionOpener` -- sin banda de
 * color ni tarjetas, solo una línea de degradé arriba, la etiqueta
 * "Anexo A" (la letra o número en grande), el título y una descripción
 * corta. Sirve para mandar al final el detalle de las tablas largas.
 * Es un bloque que vive adentro de `PdfPage`: no se parte entre hojas
 * (`wrap={false}`) y no queda solo al pie (necesita ~60pt de contenido
 * debajo). `logo` (opcional) pone el logo de un programa a la derecha.
 */
export function AppendixOpener({
  letra,
  titulo,
  descripcion,
  etiqueta = 'Anexo',
  logo,
  logoFit = 'square',
  theme = 'brand',
  orientation = 'landscape',
}: {
  /** Letra o número del anexo: `"A"`, `1`. */
  letra: string | number
  titulo: string
  descripcion?: string
  /** Texto antes de la letra -- por defecto `"Anexo"`. */
  etiqueta?: string
  logo?: string
  logoFit?: LogoFit
  theme?: PresentationTheme
  orientation?: 'portrait' | 'landscape'
}) {
  const t = themeTokens(theme)
  const cw = contentWidth(orientation)
  const chip = logoChipSize(logoFit, cw * 0.34)
  const LETTER_WIDTH = mm(20)
  const textWidth = cw - LETTER_WIDTH - 16 - (logo ? chip.width + 16 : 0)
  const letter = displayValue(letra)
  const titleFit = wrapLabel(titulo, textWidth, { size: 20, weight: weight.extraBold }, { maxLines: 2, minSize: 13 })
  const descFit = descripcion ? wrapLabel(descripcion, textWidth, { size: 9.5, weight: weight.regular }, { maxLines: 3, minSize: 7.5 }) : null

  return (
    <View wrap={false} minPresenceAhead={60} style={{ width: cw, marginTop: 6, marginBottom: 10 }}>
      <Svg width={cw} height={3}>
        <BrandGradientDef id="appendixOpenerRule" width={cw} height={3} stops={t.gradient} />
        <Rect x={0} y={0} width={cw} height={3} rx={1.5} fill="url(#appendixOpenerRule)" />
      </Svg>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 12, paddingBottom: 6 }}>
        <View style={{ width: LETTER_WIDTH }}>
          <Text style={{ fontFamily, fontWeight: weight.semiBold, fontSize: 8, color: colors.textSecondary }}>{etiqueta}</Text>
          <PdfText style={{ fontFamily: fontFor(letter), fontWeight: weight.extraBold, fontSize: 34, lineHeight: 1.05, color: t.numberOnWhite }}>{letter}</PdfText>
        </View>
        <View style={{ width: textWidth, marginLeft: 16 }}>
          <Text style={{ fontFamily, fontWeight: weight.extraBold, fontSize: titleFit.size, lineHeight: 1.15, color: colors.navy }}>{titleFit.lines.join('\n')}</Text>
          {descFit && (
            <View style={{ marginTop: 4 }}>
              <Text style={{ fontFamily, fontWeight: weight.regular, fontSize: descFit.size, lineHeight: 1.3, color: colors.textSecondary }}>{descFit.lines.join('\n')}</Text>
            </View>
          )}
        </View>
        {logo && (
          <View style={{ marginLeft: 'auto' }}>
            <LogoChip src={logo} height={Math.min(chip.maxHeight, mm(16))} fit={logoFit} width={chip.width} />
          </View>
        )}
      </View>
    </View>
  )
}
