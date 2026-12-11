// Casos borde de las piezas nuevas (v0.6.0): datos vacíos, NaN, textos
// larguísimos, pocas/muchas tarjetas -- tienen que renderizar sin
// romper y sin sacar texto de la hoja. argv: out, orientation.
import { writeFileSync } from 'node:fs'
import { Document, renderToBuffer } from '@react-pdf/renderer'
import {
  PdfPage, CoverPage, TableOfContents, SectionOpener, BigNumbersPage, TeamCards, Timeline, ClosingPage,
} from '../../dist/index.js'

const out = process.argv[2]
const orientation = process.argv[3] ?? 'landscape'
const LARGO = 'Un texto larguísimo que no entra en una sola línea y tiene que cortarse sin desbordar la hoja ni pisar nada'

const Doc = () => (
  <Document>
    <CoverPage orientation={orientation} title={LARGO} subtitle={LARGO} period={LARGO} issuedAt="" />
    <PdfPage orientation={orientation} header="firstPageOnlyCompact">
      <TableOfContents orientation={orientation} items={[]} />
      <TableOfContents orientation={orientation} items={Array.from({ length: 9 }, (_, i) => ({ numero: i + 1, titulo: LARGO, hoja: i + 3 }))} />
      <SectionOpener orientation={orientation} numero={1} titulo={LARGO} descripcion={LARGO}
        cards={[{ value: '1', label: LARGO, detail: LARGO }]} />
      <SectionOpener orientation={orientation} numero="02" titulo="Seis tarjetas"
        cards={Array.from({ length: 6 }, (_, i) => ({ value: 1234567 * (i + 1), label: `Rótulo ${i}`, detail: 'detalle' }))} />
      <SectionOpener orientation={orientation} numero={3} titulo="Sin tarjetas" cards={[]} />
      <SectionOpener variant="light" orientation={orientation} numero={4} titulo={LARGO} cards={[{ value: NaN, label: 'Valor no numérico' }]} />
      <TeamCards orientation={orientation} members={[]} />
      <TeamCards orientation={orientation} members={[
        { nombre: LARGO, rol: LARGO, stats: [{ label: LARGO, value: '1' }, { label: 'b', value: '2' }, { label: 'c', value: '3' }, { label: 'd', value: '4' }, { label: 'e', value: '5' }] },
        { nombre: '', stats: [] },
      ]} />
      <Timeline orientation={orientation} data={[]} />
      <Timeline orientation={orientation} data={Array.from({ length: 12 }, (_, i) => ({ label: `M${i}`, value: 0 }))} />
      <Timeline orientation={orientation} data={[{ label: 'Solo', value: NaN }, { label: 'Neg', value: -4 }]} />
    </PdfPage>
    <BigNumbersPage orientation={orientation} title={LARGO} figures={[{ value: '1', label: 'Una sola' }, { value: '1.234.567.890', label: LARGO }]} />
    <BigNumbersPage variant="light" orientation={orientation} title="Ocho"
      figures={Array.from({ length: 8 }, (_, i) => ({ value: String((i + 1) * 1111), label: `Cifra ${i + 1}` }))} />
    <ClosingPage orientation={orientation} title={LARGO} text={LARGO} />
    <ClosingPage variant="light" orientation={orientation} title="Fin" />
  </Document>
)

writeFileSync(out, await renderToBuffer(<Doc />))
