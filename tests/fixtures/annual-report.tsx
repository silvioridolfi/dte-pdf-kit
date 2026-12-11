// Fixture del pedido v0.6.0 (informe anual "estilo presentación"):
// portada, índice, "el año en números", 4 aperturas de sección con una
// tabla corta debajo, equipo + línea de tiempo y cierre -- 9 hojas.
// argv: out, variant ('gradient'|'light'), orientation ('landscape'|'portrait').
import { writeFileSync } from 'node:fs'
import { Document, View } from '@react-pdf/renderer'
import {
  PdfPage, SectionTitle, DataTable, Text,
  CoverPage, TableOfContents, SectionOpener, BigNumbersPage, TeamCards, Timeline, ClosingPage,
} from '../../dist/index.js'
import { renderToBuffer } from '@react-pdf/renderer'

const out = process.argv[2]
const variant = process.argv[3] ?? 'gradient'
const orientation = process.argv[4] ?? 'landscape'

const SECCIONES = ['Clubes de Tecnología', 'Escuelas acompañadas', 'Encuentros territoriales', 'Formación docente']
const cards = (i) => [
  { value: `${(i + 1) * 12}`, label: 'Acciones realizadas', detail: '+3 respecto del año anterior' },
  { value: `${(i + 1) * 340}`, label: 'Estudiantes alcanzados' },
  { value: `${(i + 1) * 7}`, label: 'Establecimientos', detail: 'En 6 distritos de la región' },
  { value: `${(i + 1) * 21}`, label: 'Encuentros' },
]
const members = Array.from({ length: 12 }, (_, i) => ({
  nombre: `Persona${i + 1} Apellido${i + 1}`,
  rol: 'Facilitador/a territorial',
  stats: [
    { label: 'Acciones', value: String(10 + i) },
    { label: 'Escuelas', value: String(3 + i) },
    { label: 'Encuentros', value: String(5 + i) },
  ],
}))
const meses = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'].map((label, i) => ({ label, value: (i * 7) % 23 }))
const rows = [1, 2, 3, 4].map((n) => ({ id: n, nombre: `Fila corta ${n}`, cantidad: n * 3 }))
const cols = [
  { key: 'n', header: 'Detalle', width: '70%', render: (r) => <Text>{r.nombre}</Text> },
  { key: 'c', header: 'Cantidad', width: '30%', align: 'right', render: (r) => <Text>{String(r.cantidad)}</Text> },
]

const Doc = () => (
  <Document>
    <CoverPage
      variant={variant}
      orientation={orientation}
      title="Informe anual del equipo territorial"
      subtitle="Región 1 · Informe anual 2026 · Equipo territorial"
      period="Enero a diciembre de 2026"
      issuedAt="Emitido el 11 de diciembre de 2026"
    />
    <PdfPage orientation={orientation} header="firstPageOnlyCompact" footerText="PIE_TEST">
      <TableOfContents
        orientation={orientation}
        items={[
          { numero: 1, titulo: SECCIONES[0], hoja: 4 },
          { numero: 2, titulo: SECCIONES[1], hoja: 5 },
          { numero: 3, titulo: SECCIONES[2], hoja: 6 },
          { numero: 4, titulo: SECCIONES[3], hoja: 7 },
          { numero: 5, titulo: 'Equipo y mes a mes', hoja: 8 },
        ]}
      />
    </PdfPage>
    <BigNumbersPage
      variant={variant}
      orientation={orientation}
      title="El año en números"
      figures={[
        { value: '248', label: 'Acciones realizadas' },
        { value: '1.320', label: 'Establecimientos' },
        { value: '96', label: 'Encuentros' },
        { value: '18.450', label: 'Asistentes' },
        { value: '12', label: 'Distritos' },
        { value: '34', label: 'Instituciones aliadas' },
      ]}
    />
    <PdfPage orientation={orientation} header="firstPageOnlyCompact" footerText="PIE_TEST">
      {SECCIONES.map((titulo, i) => (
        <View key={titulo} break={i > 0}>
          <SectionOpener
            variant={variant}
            orientation={orientation}
            numero={i + 1}
            titulo={titulo}
            descripcion="Resumen de lo realizado durante el año en esta línea de trabajo."
            cards={cards(i)}
          />
          <SectionTitle>{`Detalle de ${titulo}`}</SectionTitle>
          <DataTable columns={cols} rows={rows} keyFor={(r) => String(r.id)} />
          {i === 0 && (
            <>
              <SectionTitle>Mes a mes</SectionTitle>
              <Timeline data={meses} orientation={orientation} />
            </>
          )}
        </View>
      ))}
    </PdfPage>
    <PdfPage orientation={orientation} header="firstPageOnlyCompact" footerText="PIE_TEST">
      <SectionTitle>Equipo</SectionTitle>
      <TeamCards members={members} orientation={orientation} />
    </PdfPage>
    <ClosingPage
      variant={variant}
      orientation={orientation}
      title="Gracias"
      text="Seguimos construyendo, junto a las escuelas, una región con más tecnología educativa."
    />
  </Document>
)

writeFileSync(out, await renderToBuffer(<Doc />))
