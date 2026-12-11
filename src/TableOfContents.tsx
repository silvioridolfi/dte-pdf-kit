import { View, Text as PdfText } from '@react-pdf/renderer'
import { colors, contentWidth, fontFamily, mm, type, weight } from './tokens.js'
import { Text } from './Text.js'
import { wrapLabel } from './text-metrics.js'
import { fontFor } from './numbers.js'
import { AccentRule, displayValue, themeTokens, type PresentationTheme } from './presentation.js'

export type TocItem = {
  /** Nivel de sangría: 1 (default, número grande), 2 (subsección, sangrada) o 3 (tercer nivel, más sangrada). */
  nivel?: 1 | 2 | 3
  /** Número de sección: `1` se muestra como `01`; en un anexo, la letra (`A`). Opcional en los niveles 2 y 3. */
  numero?: string | number
  titulo: string
  /** Hoja donde arranca la sección (la calcula quien arma el informe:
   * @react-pdf/renderer no permite referenciar la hoja de otro
   * elemento desde un `render`). */
  hoja: string | number
}

const NUMBER_WIDTH = mm(17)
const PAGE_WIDTH = mm(20)
const COLUMN_GAP = mm(14)

function formatNumero(n: string | number | undefined): string {
  if (n === undefined) return ''
  const s = displayValue(n)
  return /^\d$/.test(s) ? `0${s}` : s
}

/**
 * Índice del informe: lista numerada de secciones, con el número en
 * grande a la izquierda, el título y, a la derecha, la hoja donde
 * arranca (`01  Clubes de Tecnología ···· hoja 4`). Cada ítem acepta `nivel`
 * (1, 2 o 3) para subsecciones sangradas, y un anexo se arma con
 * `numero: 'A'`. Va adentro de un
 * `PdfPage` (queda con el pie institucional). Con más de 6 secciones
 * en apaisado se parte solo en dos columnas (`columns` lo fuerza).
 */
export function TableOfContents({
  items,
  title = 'Índice',
  columns,
  theme = 'brand',
  orientation = 'landscape',
}: {
  items: TocItem[]
  theme?: PresentationTheme
  title?: string
  columns?: 1 | 2
  orientation?: 'portrait' | 'landscape'
}) {
  if (items.length === 0) return null

  const cols = columns ?? (orientation === 'landscape' && items.length > 6 ? 2 : 1)
  const colWidth = (contentWidth(orientation) - COLUMN_GAP * (cols - 1)) / cols
  const t = themeTokens(theme)
  const perColumn = Math.ceil(items.length / cols)
  const groups: TocItem[][] = []
  for (let i = 0; i < items.length; i += perColumn) groups.push(items.slice(i, i + perColumn))

  return (
    <View>
      <View wrap={false} style={{ marginBottom: 14 }}>
        <Text style={{ ...type.h1, marginBottom: 6 }}>{title}</Text>
        <AccentRule color={t.accentOnWhite} />
      </View>
      <View style={{ flexDirection: 'row', gap: COLUMN_GAP }}>
        {groups.map((group, gi) => (
          <View key={gi} style={{ width: colWidth }}>
            {group.map((item, i) => {
              const level = item.nivel ?? 1
              const indent = level === 1 ? 0 : level === 2 ? NUMBER_WIDTH : NUMBER_WIDTH + mm(8)
              const numText = formatNumero(item.numero)
              const numWidth = level === 1 ? NUMBER_WIDTH : mm(9)
              const numSize = level === 1 ? 22 : level === 2 ? 11 : 9
              const titleSize = level === 1 ? 12 : level === 2 ? 10.5 : 9.5
              const titleWeight = level === 1 ? weight.semiBold : level === 2 ? weight.medium : weight.regular
              const titleWidth = colWidth - indent - numWidth - PAGE_WIDTH - 16
              const fit = wrapLabel(item.titulo, titleWidth, { size: titleSize, weight: titleWeight }, { maxLines: 2, minSize: titleSize * 0.75 })
              const lines = fit.lines
              return (
                <View
                  key={i}
                  wrap={false}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingLeft: indent,
                    paddingVertical: level === 1 ? 8 : 4,
                    borderBottomWidth: level === 1 ? 0.75 : 0.5,
                    borderBottomColor: level === 1 ? colors.border : colors.borderSoft,
                  }}
                >
                  {!numText && <View style={{ width: numWidth }} />}
                  {numText && (
                    <PdfText style={{ width: numWidth, fontFamily: fontFor(numText), fontWeight: level === 1 ? weight.extraBold : weight.bold, fontSize: numSize, color: level === 1 ? t.numberOnWhite : colors.textSecondary }}>
                      {numText}
                    </PdfText>
                  )}
                  <View style={{ width: titleWidth, marginRight: 16 }}>
                    <Text style={{ fontFamily, fontWeight: titleWeight, fontSize: fit.size, lineHeight: 1.2, color: level === 3 ? colors.text : colors.navy }}>
                      {lines.join('\n')}
                    </Text>
                  </View>
                  <View style={{ width: PAGE_WIDTH, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'baseline', gap: 3 }}>
                    <PdfText style={{ fontFamily, fontWeight: weight.medium, fontSize: level === 1 ? 8 : 7, color: colors.textMuted }}>
                      hoja
                    </PdfText>
                    <PdfText style={{ fontFamily: fontFor(displayValue(item.hoja)), fontWeight: weight.bold, fontSize: level === 1 ? 14 : 10, color: colors.navy }}>{displayValue(item.hoja)}</PdfText>
                  </View>
                </View>
              )
            })}
          </View>
        ))}
      </View>
    </View>
  )
}
