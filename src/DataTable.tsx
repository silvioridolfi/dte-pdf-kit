import type { ReactNode } from 'react'
import { View, Text, StyleSheet } from '@react-pdf/renderer'
import { colors, fontFamily, table, weight } from './tokens.js'

export type DataTableAlign = 'left' | 'center' | 'right'
export type DataTableDensity = 'default' | 'compact'

export type DataTableColumn<T> = {
  key: string
  header: string
  /** Ancho de la columna: número en pt o string en "%". */
  width: number | string
  align?: DataTableAlign
  /** Columna de números: alinea a la derecha (encabezado incluido) salvo
   * que `align` diga otra cosa. Las celdas de números del kit ya usan
   * cifras tabulares, así los dígitos quedan en columna. */
  numeric?: boolean
  render: (row: T) => ReactNode
}

const ALIGN_ITEMS: Record<DataTableAlign, 'flex-start' | 'center' | 'flex-end'> = {
  left: 'flex-start',
  center: 'center',
  right: 'flex-end',
}
const TEXT_ALIGN: Record<DataTableAlign, 'left' | 'center' | 'right'> = {
  left: 'left',
  center: 'center',
  right: 'right',
}

const styles = StyleSheet.create({
  table: { marginBottom: 6 },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: colors.navy,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    paddingVertical: 5,
    paddingHorizontal: 5,
  },
  headerCell: {
    fontFamily,
    fontWeight: weight.semiBold,
    fontSize: 7.8,
    color: colors.white,
    paddingHorizontal: table.cellGutter,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5,
    borderBottomWidth: 0.75,
    borderBottomColor: colors.borderSoft,
  },
  rowZebra: { backgroundColor: colors.rowZebra },
  cell: { paddingHorizontal: table.cellGutter },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5,
    paddingVertical: 3.5,
    backgroundColor: colors.cardBg,
    borderBottomWidth: 0.75,
    borderBottomColor: colors.border,
  },
  groupLabel: { fontFamily, fontWeight: weight.bold, fontSize: 8, color: colors.navy, paddingHorizontal: table.cellGutter },
  subtotalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5,
    borderTopWidth: 0.75,
    borderTopColor: colors.border,
    borderBottomWidth: 0.75,
    borderBottomColor: colors.borderSoft,
    backgroundColor: colors.cardBg,
  },
})

type TableItem<T> =
  | { kind: 'group'; key: string; label: string }
  | { kind: 'row'; key: string; row: T; zebra: boolean }
  | { kind: 'subtotal'; key: string; cells: Record<string, ReactNode> }

function alignOf<T>(col: DataTableColumn<T>): DataTableAlign {
  return col.align ?? (col.numeric ? 'right' : 'left')
}

/**
 * Tabla genérica del kit: encabezado navy con esquinas redondeadas
 * (repite solo en cada página si la tabla no entra entera, vía el prop
 * `fixed` de @react-pdf/renderer -- ver nota en el header de esta fila),
 * filas con zebra clarito. Cada columna define su propio render de
 * celda, así puede ser una celda de texto simple o cualquiera de las
 * celdas especiales de cells.tsx (distrito, insignias, ranking, etc.).
 *
 * Cada columna tiene un gutter horizontal fijo (`table.cellGutter`)
 * para que el texto de una celda no toque el de la siguiente. `density`
 * (`"compact"` por defecto desde que existe ese gutter) controla el
 * alto de fila -- `"default"` es el alto que tenía el kit antes del
 * gutter, para una tabla puntual que lo necesite más espaciada.
 */
export function DataTable<T>({
  columns,
  rows,
  keyFor,
  density = 'compact',
  groupBy,
  groupLabel,
  subtotal,
  minRowsAtStart = 2,
  minRowsAtEnd = 2,
}: {
  columns: DataTableColumn<T>[]
  rows: T[]
  keyFor: (row: T) => string
  density?: DataTableDensity
  /** Agrupa las filas CONSECUTIVAS con la misma clave (ordená las filas
   * por grupo antes): antes de cada grupo se dibuja una fila de
   * encabezado de grupo. */
  groupBy?: (row: T) => string
  /** Texto del encabezado de grupo -- por defecto, la clave. */
  groupLabel?: (key: string, rows: T[]) => string
  /** Fila de subtotal al final de cada grupo (requiere `groupBy`): un
   * objeto `{ [columna.key]: contenido }`; la primera columna sin
   * contenido propio dice "Subtotal". */
  subtotal?: (rows: T[], key: string) => Record<string, ReactNode>
  /** Cuántas filas de datos se pegan al
   * principio (con su encabezado de grupo): la tabla arranca bajo su título solo si entran, y si no
   * pasa entera a la hoja siguiente -- nunca queda una sola fila
   * suelta al pie de la hoja. Default 2. */
  minRowsAtStart?: number
  /** Cuántas filas se pegan al final: la última hoja de la tabla
   * nunca queda con una fila huérfana. Default 2. */
  minRowsAtEnd?: number
}) {
  const rowPaddingVertical = table.density[density].rowPaddingVertical

  // Lista plana de ítems (encabezado de grupo / fila / subtotal) y qué
  // ítems se pegan con el siguiente (`glue[i]`): un encabezado de grupo
  // con su primera fila, un subtotal con la fila anterior, las primeras
  // `minRowsAtStart` y las últimas `minRowsAtEnd`.
  const items: TableItem<T>[] = []
  const glue: boolean[] = []
  let dataIndex = 0
  const push = (item: TableItem<T>, glueNext = false) => {
    items.push(item)
    glue.push(glueNext)
  }

  if (groupBy) {
    const groups: { key: string; rows: T[] }[] = []
    for (const row of rows) {
      const key = groupBy(row)
      const last = groups[groups.length - 1]
      if (last && last.key === key) last.rows.push(row)
      else groups.push({ key, rows: [row] })
    }
    groups.forEach((g, gi) => {
      push({ kind: 'group', key: `g-${gi}-${g.key}`, label: groupLabel ? groupLabel(g.key, g.rows) : g.key }, true)
      g.rows.forEach((row, ri) => {
        const isLast = ri === g.rows.length - 1
        push({ kind: 'row', key: keyFor(row), row, zebra: dataIndex++ % 2 === 1 }, isLast && !!subtotal)
      })
      if (subtotal) push({ kind: 'subtotal', key: `s-${gi}-${g.key}`, cells: subtotal(g.rows, g.key) })
    })
  } else {
    rows.forEach((row) => push({ kind: 'row', key: keyFor(row), row, zebra: dataIndex++ % 2 === 1 }))
  }

  // Las primeras `minRowsAtStart` filas de datos (con el encabezado de
  // grupo que las precede) y las últimas `minRowsAtEnd` (con el subtotal
  // que las sigue) quedan pegadas.
  const rowPositions = items.flatMap((it, i) => (it.kind === 'row' ? [i] : []))
  if (rowPositions.length > 0) {
    const startEnd = rowPositions[Math.min(Math.max(minRowsAtStart, 1), rowPositions.length) - 1]
    for (let i = 0; i < startEnd; i++) glue[i] = true
    const endStart = rowPositions[Math.max(0, rowPositions.length - Math.max(minRowsAtEnd, 1))]
    for (let i = endStart; i < items.length - 1; i++) glue[i] = true
  }

  const chunks: TableItem<T>[][] = []
  items.forEach((item, i) => {
    if (i > 0 && glue[i - 1]) chunks[chunks.length - 1].push(item)
    else chunks.push([item])
  })

  const renderItem = (item: TableItem<T>, wrap: boolean) => {
    if (item.kind === 'group') {
      return (
        <View key={item.key} style={styles.groupRow} wrap={wrap}>
          <Text style={styles.groupLabel}>{item.label}</Text>
        </View>
      )
    }
    if (item.kind === 'subtotal') {
      const labelCol = columns.find((c) => item.cells[c.key] === undefined)
      return (
        <View key={item.key} style={[styles.subtotalRow, { paddingVertical: rowPaddingVertical }]} wrap={wrap}>
          {columns.map((col) => {
            const content = item.cells[col.key]
            return (
              <View key={col.key} style={[styles.cell, { width: col.width, alignItems: ALIGN_ITEMS[alignOf(col)] }]}>
                {content !== undefined ? (
                  typeof content === 'string' || typeof content === 'number' ? (
                    <Text style={{ fontFamily, fontWeight: weight.bold, fontSize: 8, color: colors.navy, textAlign: TEXT_ALIGN[alignOf(col)] }}>{content}</Text>
                  ) : (
                    content
                  )
                ) : col === labelCol ? (
                  <Text style={{ fontFamily, fontWeight: weight.bold, fontSize: 8, color: colors.navy }}>Subtotal</Text>
                ) : null}
              </View>
            )
          })}
        </View>
      )
    }
    return (
      <View key={item.key} style={[styles.row, { paddingVertical: rowPaddingVertical }, item.zebra ? styles.rowZebra : undefined]} wrap={wrap}>
        {columns.map((col) => (
          <View key={col.key} style={[styles.cell, { width: col.width, alignItems: ALIGN_ITEMS[alignOf(col)] }]}>
            {col.render(item.row)}
          </View>
        ))}
      </View>
    )
  }

  return (
    <View style={styles.table}>
      {/* `fixed` acá no es "posición absoluta en la página" (como el
          header/footer institucionales) -- dentro de un contenedor que
          sí puede partirse entre páginas, le dice al paginador que este
          hijo se repita en cada página resultante. Así el encabezado de
          la tabla vuelve a aparecer arriba si la lista de filas no
          entra entera en una sola hoja. */}
      <View style={styles.headerRow} fixed>
        {columns.map((col) => (
          <Text key={col.key} style={[styles.headerCell, { width: col.width, textAlign: TEXT_ALIGN[alignOf(col)] }]}>
            {col.header}
          </Text>
        ))}
      </View>
      {chunks.map((chunk) =>
        chunk.length === 1 ? (
          renderItem(chunk[0], false)
        ) : (
          <View key={`c-${chunk[0].key}`} wrap={false}>
            {chunk.map((item) => renderItem(item, false))}
          </View>
        ),
      )}
    </View>
  )
}
