// Slot `logo` (v0.6.0) de CoverPage y SectionOpener. argv: out,
// variant, orientation, logoPath ('' = sin logo). Títulos y descripción
// largos a propósito, para comprobar que el texto respeta la ficha.
import { writeFileSync } from 'node:fs'
import { Document, renderToBuffer } from '@react-pdf/renderer'
import { PdfPage, CoverPage, SectionOpener } from '../../dist/index.js'

const out = process.argv[2]
const variant = process.argv[3]
const orientation = process.argv[4]
const logo = process.argv[5] || undefined
const LARGO = 'Titulo muy largo ocupando varias palabras para forzar cortes de linea dentro de la banda'

const Doc = () => (
  <Document>
    <CoverPage variant={variant} orientation={orientation} logo={logo} title={LARGO} subtitle="Subtitulo de prueba" period="Periodo" issuedAt="Fecha" />
    <PdfPage orientation={orientation} header="firstPageOnlyCompact">
      <SectionOpener variant={variant} orientation={orientation} logo={logo} numero={1} titulo={LARGO} descripcion={LARGO}
        cards={[{ value: 1, label: 'Uno' }, { value: 2, label: 'Dos' }, { value: 3, label: 'Tres' }]} />
    </PdfPage>
  </Document>
)
writeFileSync(out, await renderToBuffer(<Doc />))
