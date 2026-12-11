// Pedido v0.7.0, punto 4: DataTable con groupBy/subtotal y sin filas
// huérfanas. argv: out, alto del relleno previo (pt), modo.
import { writeFileSync } from 'node:fs'
import { Document, View, Text, renderToBuffer } from '@react-pdf/renderer'
import { PdfPage, SectionTitle, DataTable } from '../../dist/index.js'

const out = process.argv[2]
const filler = Number(process.argv[3] ?? 0)
const modo = process.argv[4] ?? 'grupos'

const rows = []
const sizes = [7, 1, 12, 3, 20, 2, 9, 14]
sizes.forEach((n, g) => {
  for (let i = 0; i < n; i++) rows.push({ id: `${g}-${i}`, grupo: `GRUPO_${g}`, nombre: `Fila ${g}.${String(i).padStart(2, '0')}`, valor: (g + 1) * 100 + i * 1111 })
})

const cell = (t) => <Text style={{ fontSize: 8 }}>{t}</Text>
const columns = [
  { key: 'n', header: 'Col A', width: '60%', render: (r) => cell(r.nombre) },
  { key: 'v', header: 'Col B', width: '40%', numeric: true, render: (r) => cell(String(r.valor)) },
]

writeFileSync(out, await renderToBuffer(
  <Document>
    <PdfPage>
      {filler > 0 && <View style={{ height: filler }} />}
      <SectionTitle>TITULO_TABLA</SectionTitle>
      {modo === 'grupos' ? (
        <DataTable
          columns={columns}
          rows={rows}
          keyFor={(r) => r.id}
          groupBy={(r) => r.grupo}
          groupLabel={(k, rs) => `${k} (${rs.length} filas)`}
          subtotal={(rs) => ({ v: String(rs.reduce((a, r) => a + r.valor, 0)) })}
        />
      ) : (
        <DataTable columns={columns} rows={rows.slice(0, 40)} keyFor={(r) => r.id} />
      )}
    </PdfPage>
  </Document>,
))
