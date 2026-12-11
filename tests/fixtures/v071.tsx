// Pedido v0.7.0, puntos 5 a 7 (entrega v0.7.1): tema tech, motivo,
// ícono, encabezado corrido, ficha de logo ancha, AppendixOpener y
// sublevels del índice. argv: out, caso, variant.
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { Document, View, Text, renderToBuffer } from '@react-pdf/renderer'
import {
  PdfPage, CoverPage, BigNumbersPage, ClosingPage, SectionOpener, SectionTitle, TableOfContents, AppendixOpener,
} from '../../dist/index.js'

const out = process.argv[2]
const caso = process.argv[3]
const variant = process.argv[4] ?? 'gradient'
// Logo "ancho" de prueba: el logo blanco del kit (1200 x 166) sobre ficha blanca no se lee, pero sirve de banner.
const logo = 'data:image/png;base64,' + readFileSync(path.join(import.meta.dirname, '..', '..', 'assets', 'footer-pba.png')).toString('base64')
const common = { theme: 'tech', variant }

const cards = [{ value: 1861, label: 'Establecimientos acompañados' }, { value: '248', label: 'Acciones' }, { value: '96', label: 'Encuentros' }]
const filler = (n) => Array.from({ length: n }, (_, i) => <View key={i} style={{ height: 600 }} wrap={false}><Text>RELLENO_{i}</Text></View>)

const casos = {
  paginas: () => [
    <CoverPage key="c" title="Informe anual 2026" subtitle="Agenda Territorial" period="Período 2026" logo={logo} logoFit="wide" {...common} />,
    <BigNumbersPage key="b" title="El año en números" figures={cards.map((c) => ({ value: c.value, label: c.label }))} logo={logo} logoFit="wide" {...common} />,
    <PdfPage key="s" orientation="landscape" header="firstPageOnly">
      <SectionOpener numero={1} titulo="Clubes de Tecnología" descripcion="Una descripción de la sección" cards={cards} icon="chart" logo={logo} logoFit="wide" theme="tech" variant={variant} />
    </PdfPage>,
    <PdfPage key="a" orientation="landscape" header="firstPageOnly">
      <AppendixOpener letra="A" titulo="Detalle de acciones por distrito" descripcion="Tablas completas del período" logo={logo} logoFit="wide" theme="tech" />
    </PdfPage>,
    <ClosingPage key="x" title="Gracias" text="Cierre" logo={logo} logoFit="wide" {...common} />,
  ],
  opener: () => [
    <PdfPage key="s" orientation="landscape" header="firstPageOnly">
      <SectionOpener numero={1} titulo="Sección" cards={cards} icon={process.argv[5] === 'sin' ? undefined : 'gear'} variant={variant} />
    </PdfPage>,
  ],
  corrido: () => [
    <PdfPage key="p" header="firstPageOnly" runningHead="CABEZAL_CORRIDO Clubes de Tecnología">
      <SectionTitle>TITULO_P1</SectionTitle>
      {filler(3)}
    </PdfPage>,
  ],
  indice: () => [
    <PdfPage key="t" orientation="landscape" header="firstPageOnly">
      <TableOfContents
        theme="tech"
        columns={1}
        items={[
          { numero: 1, titulo: 'NIVEL_UNO', hoja: 4 },
          { nivel: 2, numero: '1.1', titulo: 'NIVEL_DOS', hoja: 5 },
          { nivel: 3, titulo: 'NIVEL_TRES', hoja: 6 },
          { numero: 'A', titulo: 'ANEXO_UNO', hoja: 20 },
          { nivel: 2, numero: 'A.1', titulo: 'ANEXO_SUB', hoja: 21 },
        ]}
      />
    </PdfPage>,
  ],
}

writeFileSync(out, await renderToBuffer(<Document>{casos[caso]()}</Document>))
