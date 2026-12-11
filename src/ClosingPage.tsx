import { View } from '@react-pdf/renderer'
import { colors, fontFamily, presentation, weight } from './tokens.js'
import { Text } from './Text.js'
import { wrapLabel } from './text-metrics.js'
import {
  AccentRule,
  ColorLogo,
  FullPage,
  WhiteLogo,
  pageSize,
  type PresentationOrientation,
  type PresentationVariant,
} from './presentation.js'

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
  variant = 'gradient',
  orientation = 'landscape',
}: {
  title?: string
  text?: string
  lines?: string[]
  variant?: PresentationVariant
  orientation?: PresentationOrientation
}) {
  const { width, height } = pageSize(orientation)
  const P = presentation.pagePadding
  const inner = width - 2 * P
  const light = variant === 'light'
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
      <AccentRule color={light ? colors.skyLight : colors.magenta} />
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
          <Text style={{ fontFamily, fontWeight: weight.medium, fontSize: 9, lineHeight: 1.4, color: light ? colors.textSecondary : colors.skyLight }}>
            {contact.join('\n')}
          </Text>
        </View>
      )}
    </View>
  )

  return (
    <FullPage orientation={orientation} variant={variant} bandRatio={bandRatio}>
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

      <View style={{ position: 'absolute', left: P, bottom: P }}>
        {light ? <ColorLogo height={presentation.logoHeight * 0.8} /> : <WhiteLogo height={presentation.logoHeight} />}
      </View>
    </FullPage>
  )
}
