import { View, Text as PdfText } from '@react-pdf/renderer'
import { colors, contentWidth, fontFamily, mm, type, weight } from './tokens.js'
import { Text } from './Text.js'
import { wrapLabel } from './text-metrics.js'
import { fontFor } from './numbers.js'
import { AccentRule, displayValue } from './presentation.js'

export type TocItem = {
  /** Número de sección: `1` se muestra como `01`. */
  numero: string | number
  titulo: string
  /** Hoja donde arranca la sección (la calcula quien arma el informe:
   * @react-pdf/renderer no permite referenciar la hoja de otro
   * elemento desde un `render`). */
  hoja: string | number
}

const NUMBER_WIDTH = mm(17)
const PAGE_WIDTH = mm(20)
const COLUMN_GAP = mm(14)

function formatNumero(n: string | number): string {
  const s = displayValue(n)
  return /^\d$/.test(s) ? `0${s}` : s
}

/**
 * Índice del informe: lista numerada de secciones, con el número en
 * grande a la izquierda, el título y, a la derecha, la hoja donde
 * arranca (`01  Clubes de Tecnología ···· hoja 4`). Va adentro de un
 * `PdfPage` (queda con el pie institucional). Con más de 6 secciones
 * en apaisado se parte solo en dos columnas (`columns` lo fuerza).
 */
export function TableOfContents({
  items,
  title = 'Índice',
  columns,
  orientation = 'landscape',
}: {
  items: TocItem[]
  title?: string
  columns?: 1 | 2
  orientation?: 'portrait' | 'landscape'
}) {
  if (items.length === 0) return null

  const cols = columns ?? (orientation === 'landscape' && items.length > 6 ? 2 : 1)
  const colWidth = (contentWidth(orientation) - COLUMN_GAP * (cols - 1)) / cols
  const titleWidth = colWidth - NUMBER_WIDTH - PAGE_WIDTH - 16
  const perColumn = Math.ceil(items.length / cols)
  const groups: TocItem[][] = []
  for (let i = 0; i < items.length; i += perColumn) groups.push(items.slice(i, i + perColumn))

  return (
    <View>
      <View wrap={false} style={{ marginBottom: 14 }}>
        <Text style={{ ...type.h1, marginBottom: 6 }}>{title}</Text>
        <AccentRule color={colors.magenta} />
      </View>
      <View style={{ flexDirection: 'row', gap: COLUMN_GAP }}>
        {groups.map((group, gi) => (
          <View key={gi} style={{ width: colWidth }}>
            {group.map((item, i) => {
              const fit = wrapLabel(item.titulo, titleWidth, { size: 12, weight: weight.semiBold }, { maxLines: 2, minSize: 9 })
              const lines = fit.lines
              return (
                <View
                  key={i}
                  wrap={false}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 8,
                    borderBottomWidth: 0.75,
                    borderBottomColor: colors.border,
                  }}
                >
                  <PdfText style={{ width: NUMBER_WIDTH, fontFamily: fontFor(formatNumero(item.numero)), fontWeight: weight.extraBold, fontSize: 22, color: colors.magenta }}>
                    {formatNumero(item.numero)}
                  </PdfText>
                  <View style={{ width: titleWidth, marginRight: 16 }}>
                    <Text style={{ fontFamily, fontWeight: weight.semiBold, fontSize: fit.size, lineHeight: 1.2, color: colors.navy }}>
                      {lines.join('\n')}
                    </Text>
                  </View>
                  <View style={{ width: PAGE_WIDTH, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'baseline', gap: 3 }}>
                    <PdfText style={{ fontFamily, fontWeight: weight.medium, fontSize: 8, color: colors.textMuted }}>
                      hoja
                    </PdfText>
                    <PdfText style={{ fontFamily: fontFor(displayValue(item.hoja)), fontWeight: weight.bold, fontSize: 14, color: colors.navy }}>{displayValue(item.hoja)}</PdfText>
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
