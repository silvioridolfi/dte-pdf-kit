import { View } from '@react-pdf/renderer'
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

/**
 * Hoja de cierre del informe: título grande ("Gracias"), un texto
 * breve opcional, líneas de contacto opcionales (`lines`) y el logo
 * institucional. Hoja a sangre con el degradé de marca, sin pie;
 * `variant="light"` la deja blanca con una banda de color arriba. Va
 * directamente dentro de `<Document>`.
 */
export function ClosingPage({
  title = 'Gracias',
  text,
  lines,
  logo,
  logoFit = 'square',
  theme = 'brand',
  motif,
  variant = 'gradient',
  orientation = 'landscape',
}: {
  title?: string
  text?: string
  lines?: string[]
  /** Logo de un programa (data URL o ruta): ficha blanca abajo a la derecha. */
  logo?: string
  logoFit?: LogoFit
  theme?: PresentationTheme
  motif?: PresentationMotif
  variant?: PresentationVariant
  orientation?: PresentationOrientation
}) {
  const { width, height } = pageSize(orientation)
  const P = presentation.pagePadding
  const inner = width - 2 * P
  const light = variant === 'light'
  const t = themeTokens(theme)
  const chip = logoChipSize(logoFit, inner * 0.4)
  const bandRatio = presentation.lightBandRatio.closing
  const textWidth = inner * 0.62
  const titleSize = presentation.displaySize.closing
  const titleFit = wrapLabel(title, textWidth, { size: titleSize, weight: weight.extraBold }, { maxLines: 2, minSize: 24 })
  const titleLines = titleFit.lines
  const bodyLines = text ? wrapLabel(text, textWidth, { size: 12, weight: weight.regular }, { maxLines: 4, minSize: 9 }).lines : []
  const contact = (lines ?? []).slice(0, 4).map((l) => wrapLabel(l, textWidth, { size: 9, weight: weight.medium }, { maxLines: 2, minSize: 7 }).lines.join(' '))

  const bandInnerHeight = height * bandRatio - P - P * 0.6

  const titleBlock = (
    <View>
      <Text style={{ fontFamily, fontWeight: weight.extraBold, fontSize: titleFit.size, lineHeight: 1.1, color: colors.white, marginBottom: 12 }}>
        {titleLines.join('\n')}
      </Text>
      <AccentRule color={light ? t.accentOnDark : theme === 'tech' ? t.accentOnDark : colors.magenta} />
    </View>
  )
  const bodyBlock = (
    <View>
      {bodyLines.length > 0 && (
        <Text
          style={{
            fontFamily,
            fontWeight: weight.regular,
            fontSize: 12,
            lineHeight: 1.35,
            color: light ? colors.text : colors.white,
          }}
        >
          {bodyLines.join('\n')}
        </Text>
      )}
      {contact.length > 0 && (
        <View style={{ marginTop: 10 }}>
          <Text style={{ fontFamily, fontWeight: weight.medium, fontSize: 9, lineHeight: 1.4, color: light ? colors.textSecondary : t.subOnDark }}>
            {contact.join('\n')}
          </Text>
        </View>
      )}
    </View>
  )

  return (
    <FullPage orientation={orientation} variant={variant} bandRatio={bandRatio} theme={theme} motif={motif}>
      {light ? (
        <>
          <View style={{ height: bandInnerHeight, justifyContent: 'flex-end' }}>{titleBlock}</View>
          <View style={{ flex: 1, paddingTop: P * 0.6 + 18 }}>{bodyBlock}</View>
        </>
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', paddingBottom: presentation.logoHeight + 20 }}>
          {titleBlock}
          <View style={{ marginTop: 16 }}>{bodyBlock}</View>
        </View>
      )}

      {logo && (
        <View style={{ position: 'absolute', right: P, bottom: P }}>
          <LogoChip src={logo} height={chip.maxHeight} fit={logoFit} width={chip.width} />
        </View>
      )}
      <View style={{ position: 'absolute', left: P, bottom: P }}>
        {light ? <ColorLogo height={presentation.logoHeight * 0.8} /> : <WhiteLogo height={presentation.logoHeight} />}
      </View>
    </FullPage>
  )
}
