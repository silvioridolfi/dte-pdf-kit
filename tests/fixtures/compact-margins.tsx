// Fixture para el pedido v0.5.6: márgenes chicos en las hojas 2+ con
// header="firstPageOnlyCompact" -- ver tests/compact-margins.test.mjs.
// ReportHero en la hoja 1, quiebre explícito (`break`) a la hoja 2 con
// un marcador (posición del primer contenido 100% predecible), y de
// ahí en más filas numeradas ("Fila N") en cantidad suficiente para
// llenar varias hojas hasta abajo: la última fila de cada hoja es la
// que se mide contra el pie. `footerText` opcional (argv[6]="1").
import { writeFileSync } from 'node:fs'
import { Document, Text, renderToBuffer } from '@react-pdf/renderer'
import { PdfPage, ReportHero } from '../../dist/index.js'

const out = process.argv[2]
const orientation = process.argv[3]
const headerMode = process.argv[4]
const rows = Number(process.argv[5] ?? '120')
const withFooterText = process.argv[6] === '1'

function Fixture() {
  return (
    <PdfPage
      header={headerMode}
      orientation={orientation}
      footerText={withFooterText ? 'Texto de pie de prueba' : undefined}
    >
      <ReportHero eyebrow="REGIÓN 1" title="Resumen" orientation={orientation} />
      {Array.from({ length: 5 }, (_, i) => (
        <Text key={`a${i}`} style={{ marginBottom: 4 }}>{`Hoja uno ${i + 1}`}</Text>
      ))}
      <Text break>MARCADOR_HOJA_2</Text>
      {Array.from({ length: rows }, (_, i) => (
        <Text key={i} style={{ marginBottom: 4 }}>{`Fila ${i + 1}`}</Text>
      ))}
    </PdfPage>
  )
}

writeFileSync(
  out,
  await renderToBuffer(
    <Document>
      <Fixture />
    </Document>,
  ),
)
