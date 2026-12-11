import { View, Svg, Circle, Text as PdfText } from '@react-pdf/renderer'
import { colors, contentWidth, fontFamily, mm, presentation, weight } from './tokens.js'
import { BrandGradientDef } from './gradient.js'
import { Text } from './Text.js'
import { wrapText } from './text-metrics.js'
import { displayValue, fitFontSize } from './presentation.js'

export type TeamStat = { label: string; value: string | number }
export type TeamMember = {
  nombre: string
  /** Debajo del nombre (ej. "Facilitador/a territorial"). */
  rol?: string
  /** Si falta, se arman con las primeras letras de las dos primeras palabras del nombre. */
  iniciales?: string
  /** Hasta 4 cifras chicas (más se ignoran). */
  stats?: TeamStat[]
}

const AVATAR = mm(13)
const MAX_STATS = 4

function initialsOf(member: TeamMember): string {
  if (member.iniciales) return member.iniciales.slice(0, 3).toUpperCase()
  const letters = member.nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => Array.from(w)[0])
    .join('')
  return (letters || '·').toUpperCase()
}

/**
 * Una tarjeta por persona: círculo con iniciales (degradé de marca),
 * nombre, rol y hasta 4 cifras chicas. Grilla de `columns` por fila
 * (4 en apaisado, 3 en vertical por defecto) que sigue en la hoja
 * siguiente si no entra: cada tarjeta es indivisible, y en apaisado
 * entran ~12 por hoja con 4 cifras. Va adentro de `PdfPage`.
 */
export function TeamCards({
  members,
  columns,
  orientation = 'landscape',
}: {
  members: TeamMember[]
  columns?: 3 | 4
  orientation?: 'portrait' | 'landscape'
}) {
  if (members.length === 0) return null

  const cols = columns ?? (orientation === 'landscape' ? 4 : 3)
  const gap = presentation.cardGap
  const cardWidth = (contentWidth(orientation) - gap * (cols - 1)) / cols
  const inner = cardWidth - 2 * presentation.cardPadding - 1.5

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, marginBottom: 6 }}>
      {members.map((m, i) => {
        const nameLines = wrapText(m.nombre || ' ', inner, { size: 9.5, weight: weight.bold }, 2).lines
        const roleLines = m.rol ? wrapText(m.rol, inner, { size: 7.5, weight: weight.regular }, 1).lines : []
        const stats = (m.stats ?? []).slice(0, MAX_STATS)
        const statWidth = stats.length > 0 ? inner / stats.length : inner
        return (
          <View
            key={i}
            wrap={false}
            style={{
              width: cardWidth,
              alignItems: 'center',
              backgroundColor: colors.white,
              borderWidth: 0.75,
              borderColor: colors.border,
              borderRadius: presentation.cardRadius,
              padding: presentation.cardPadding,
            }}
          >
            <View style={{ width: AVATAR, height: AVATAR, position: 'relative', marginBottom: 6 }}>
              <Svg width={AVATAR} height={AVATAR}>
                <BrandGradientDef id="teamAvatarGrad" width={AVATAR} height={AVATAR} />
                <Circle cx={AVATAR / 2} cy={AVATAR / 2} r={AVATAR / 2} fill="url(#teamAvatarGrad)" />
              </Svg>
              <View style={{ position: 'absolute', top: 0, left: 0, width: AVATAR, height: AVATAR, alignItems: 'center', justifyContent: 'center' }}>
                <PdfText style={{ fontFamily, fontWeight: weight.bold, fontSize: 12, color: colors.white }}>{initialsOf(m)}</PdfText>
              </View>
            </View>
            <Text style={{ fontFamily, fontWeight: weight.bold, fontSize: 9.5, lineHeight: 1.2, color: colors.navy, textAlign: 'center' }}>
              {nameLines.join('\n')}
            </Text>
            {roleLines.length > 0 && (
              <View style={{ marginTop: 2 }}>
                <Text style={{ fontFamily, fontWeight: weight.regular, fontSize: 7.5, color: colors.textSecondary, textAlign: 'center' }}>
                  {roleLines.join('\n')}
                </Text>
              </View>
            )}
            {stats.length > 0 && (
              <View style={{ flexDirection: 'row', marginTop: 8, paddingTop: 6, borderTopWidth: 0.75, borderTopColor: colors.borderSoft, width: inner }}>
                {stats.map((s, si) => {
                  const value = displayValue(s.value)
                  const labelLines = wrapText(s.label, statWidth, { size: 6.5, weight: weight.medium }, 2).lines
                  return (
                    <View key={si} style={{ width: statWidth, alignItems: 'center' }}>
                      <PdfText
                        style={{
                          fontFamily,
                          fontWeight: weight.bold,
                          fontSize: fitFontSize(value, statWidth, [12, 10, 8.5, 7], weight.bold),
                          color: colors.navy,
                        }}
                      >
                        {value}
                      </PdfText>
                      <Text style={{ fontFamily, fontWeight: weight.medium, fontSize: 6.5, lineHeight: 1.2, color: colors.textMuted, textAlign: 'center' }}>
                        {labelLines.join('\n')}
                      </Text>
                    </View>
                  )
                })}
              </View>
            )}
          </View>
        )
      })}
    </View>
  )
}
