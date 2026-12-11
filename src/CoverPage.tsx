import { View, Image } from '@react-pdf/renderer'
import { colors, fontFamily, presentation, weight } from './tokens.js'
import { Text } from './Text.js'
import { wrapLabel } from './text-metrics.js'
import {
  AccentRule,
  ColorLogo,
  FullPage,
  LogoChip,
  WhiteLogo,
  logoChipSize,
  pageSize,
  themeTokens,
  type LogoFit,
  type PresentationOrientation,
  type PresentationTheme,
  type PresentationVariant,
} from './presentation.js'
import type { PresentationMotif } from './motif.js'

/** Máximo de líneas del título (después trunca con "…"). */
const TITLE_MAX_LINES = 3

/**
 * Portada del informe: hoja A4 a sangre con el degradé de marca,
 * título grande, subtítulo, período y fecha de emisión, y el logo
 * institucional. Sin número de hoja ni pie. Va directamente dentro de
 * `<Document>` (es una `<Page>` propia, no se mete en `PdfPage`).
 *
 * `variant="light"`: fondo blanco con una banda de degradé arriba (el
 * título va en la banda, el logo en colores abajo) -- gasta mucho
 * menos tinta al imprimir. `image` (opcional): data URL o ruta de una
 * imagen institucional propia, en una tarjeta redondeada a la derecha
 * -- sin imagen la portada se ve completa igual.
 */
export function CoverPage({
  title,
  subtitle,
  period,
  issuedAt,
  image,
  logo,
  logoFit = 'square',
  theme = 'brand',
  motif,
  variant = 'gradient',
  orientation = 'landscape',
}: {
  title: string
  subtitle?: string
  period?: string
  issuedAt?: string
  image?: string
  /** Logo de un programa (data URL o ruta): va en una ficha blanca arriba, junto al logo institucional. */
  logo?: string
  /** `"wide"` para logos tipo banner (ficha de 70 x 14 mm). */
  logoFit?: LogoFit
  /** `"tech"`: azul noche + cian + violeta. */
  theme?: PresentationTheme
  /** Motivo de fondo -- por defecto `circles` (brand) / `dots` (tech). */
  motif?: PresentationMotif
  variant?: PresentationVariant
  orientation?: PresentationOrientation
}) {
  const { width, height } = pageSize(orientation)
  const P = presentation.pagePadding
  const inner = width - 2 * P
  const light = variant === 'light'
  const t = themeTokens(theme)
  const chip = logoChipSize(logoFit, inner * 0.45)
  const bandRatio = presentation.lightBandRatio.cover
  const bandHeight = height * bandRatio
  const sectionAHeight = light ? bandHeight - P - P * 0.6 : (height - 2 * P) * 0.78
  const textWidth = image ? inner * 0.55 : inner * 0.7
  const titleSize = presentation.displaySize.cover
  const titleFit = wrapLabel(title, textWidth, { size: titleSize, weight: weight.extraBold }, { maxLines: TITLE_MAX_LINES, minSize: 22 })
  const titleLines = titleFit.lines
  const subtitleLines = subtitle ? wrapLabel(subtitle, textWidth, { size: 15, weight: weight.medium }, { maxLines: 2, minSize: 10 }).lines : []
  const periodLines = period ? wrapLabel(period, inner * 0.6, { size: 11, weight: weight.bold }, { maxLines: 2, minSize: 8 }).lines : []
  const dateLines = issuedAt ? wrapLabel(issuedAt, inner * 0.6, { size: 9, weight: weight.regular }, { maxLines: 2, minSize: 7 }).lines : []

  const metaPeriod = light ? colors.navy : colors.white
  const metaDate = light ? colors.textSecondary : t.subOnDark

  return (
    <FullPage orientation={orientation} variant={variant} bandRatio={bandRatio} theme={theme} motif={motif}>
      {image && (
        <View
          style={{
            position: 'absolute',
            top: P,
            right: P,
            width: inner * 0.34,
            height: light ? bandHeight - 1.6 * P : height - 2 * P,
            borderRadius: presentation.cardRadius,
            overflow: 'hidden',
          }}
        >
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </View>
      )}

      <View style={{ height: sectionAHeight, justifyContent: light && !logo ? 'flex-end' : 'space-between' }}>
        {light ? (
          logo ? <LogoChip src={logo} height={chip.maxHeight} fit={logoFit} width={chip.width} /> : null
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <WhiteLogo height={presentation.logoHeight} />
            {logo && <LogoChip src={logo} height={chip.maxHeight} fit={logoFit} width={chip.width} />}
          </View>
        )}
        <View>
          <Text
            style={{
              fontFamily,
              fontWeight: weight.extraBold,
              fontSize: titleFit.size,
              lineHeight: 1.1,
              color: colors.white,
              marginBottom: 12,
            }}
          >
            {titleLines.join('\n')}
          </Text>
          <AccentRule color={t.accentOnDark} />
          {subtitleLines.length > 0 && (
            <View style={{ marginTop: 12 }}>
              <Text style={{ fontFamily, fontWeight: weight.medium, fontSize: 15, lineHeight: 1.25, color: t.subOnDark }}>
                {subtitleLines.join('\n')}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <View>
          {periodLines.length > 0 && (
            <Text
              style={{
                fontFamily,
                fontWeight: weight.bold,
                fontSize: 11,
                color: metaPeriod,
              }}
            >
              {periodLines.join('\n')}
            </Text>
          )}
          {dateLines.length > 0 && (
            <View style={{ marginTop: 3 }}>
              <Text style={{ fontFamily, fontWeight: weight.regular, fontSize: 9, color: metaDate }}>{dateLines.join('\n')}</Text>
            </View>
          )}
        </View>
        {light && <ColorLogo height={presentation.logoHeight * 0.8} />}
      </View>
    </FullPage>
  )
}
