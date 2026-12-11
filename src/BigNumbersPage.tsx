import { View } from '@react-pdf/renderer'
import { colors, fontFamily, presentation, weight } from './tokens.js'
import { Text } from './Text.js'
import { wrapLabel } from './text-metrics.js'
import { fontFor } from './numbers.js'
import {
  FullPage,
  LogoChip,
  displayValue,
  fitFontSize,
  logoChipSize,
  pageSize,
  themeTokens,
  type LogoFit,
  type PresentationOrientation,
  type PresentationTheme,
  type PresentationVariant,
} from './presentation.js'
import type { PresentationMotif } from './motif.js'

export type BigFigure = { value: string | number; label: string }

const MAX_FIGURES = 6
const FIGURE_SIZES = [presentation.displaySize.figure, 34, 28, 24, 20, 16]

/**
 * Hoja de cifras grandes ("El año en números"): título arriba y de 4
 * a 6 cifras muy grandes con su rótulo (más de 6 se ignoran; menos de
 * 4 también funcionan). Hoja a sangre con el degradé de marca y
 * texto blanco, sin pie; `variant="light"` la deja blanca con una
 * banda de color arriba y las cifras en navy. Va directamente dentro
 * de `<Document>`. El tamaño de cada cifra baja solo si no entra en su
 * columna.
 */
export function BigNumbersPage({
  title,
  subtitle,
  figures,
  logo,
  logoFit = 'square',
  theme = 'brand',
  motif,
  variant = 'gradient',
  orientation = 'landscape',
}: {
  title: string
  subtitle?: string
  figures: BigFigure[]
  /** Logo de un programa (data URL o ruta): ficha blanca arriba a la derecha. */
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
  const textMax = logo ? Math.min(inner * 0.8, inner - chip.width - 24) : inner * 0.8
  const bandRatio = presentation.lightBandRatio.bigNumbers
  const shown = figures.slice(0, MAX_FIGURES)
  const n = shown.length

  const cols = orientation === 'landscape' ? (n <= 4 ? Math.max(n, 1) : 3) : Math.min(2, Math.max(n, 1))
  const gap = 22
  const colWidth = (inner - gap * (cols - 1)) / cols
  const rows: BigFigure[][] = []
  for (let i = 0; i < n; i += cols) rows.push(shown.slice(i, i + cols))

  const titleFit = wrapLabel(title, textMax, { size: 26, weight: weight.extraBold }, { maxLines: 2, minSize: 16 })
  const titleLines = titleFit.lines
  const subtitleLines = subtitle ? wrapLabel(subtitle, textMax, { size: 11, weight: weight.medium }, { maxLines: 2, minSize: 8 }).lines : []
  const bandInnerHeight = height * bandRatio - P - P * 0.6

  const valueColor = light ? colors.navy : colors.white
  const labelColor = light ? colors.text : colors.white
  const ruleColor = light ? t.accentOnWhite : t.accentOnDark

  return (
    <FullPage orientation={orientation} variant={variant} bandRatio={bandRatio} theme={theme} motif={motif}>
      {logo && (
        <View style={{ position: 'absolute', top: presentation.pagePadding, right: presentation.pagePadding }}>
          <LogoChip src={logo} height={chip.maxHeight} fit={logoFit} width={chip.width} />
        </View>
      )}
      <View style={light ? { height: bandInnerHeight, justifyContent: 'flex-end' } : undefined}>
        <Text style={{ fontFamily, fontWeight: weight.extraBold, fontSize: titleFit.size, lineHeight: 1.15, color: colors.white }}>
          {titleLines.join('\n')}
        </Text>
        {subtitleLines.length > 0 && (
          <View style={{ marginTop: 5 }}>
            <Text style={{ fontFamily, fontWeight: weight.medium, fontSize: 11, color: t.subOnDark }}>{subtitleLines.join('\n')}</Text>
          </View>
        )}
      </View>

      <View style={{ flex: 1, justifyContent: 'center', gap: 28, paddingTop: light ? 14 : 0 }}>
        {rows.map((row, ri) => (
          <View key={ri} style={{ flexDirection: 'row', gap }}>
            {row.map((f, fi) => {
              const value = displayValue(f.value)
              const size = fitFontSize(value, colWidth, FIGURE_SIZES, weight.extraBold)
              const labelFit = wrapLabel(f.label, colWidth, { size: 11, weight: weight.medium }, { maxLines: 2, minSize: 8 })
              const labelLines = labelFit.lines
              return (
                <View key={fi} style={{ width: colWidth }}>
                  <Text style={{ fontFamily: fontFor(value), fontWeight: weight.extraBold, fontSize: size, lineHeight: 1.1, color: valueColor }}>{value}</Text>
                  <View style={{ width: 28, height: 2, backgroundColor: ruleColor, marginTop: 6, marginBottom: 6 }} />
                  <Text style={{ fontFamily, fontWeight: weight.medium, fontSize: labelFit.size, lineHeight: 1.25, color: labelColor }}>
                    {labelLines.join('\n')}
                  </Text>
                </View>
              )
            })}
          </View>
        ))}
      </View>
    </FullPage>
  )
}
