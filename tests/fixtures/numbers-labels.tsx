// Pedido v0.7.0, punto 1: números es-AR + cifras tabulares, etiquetas que
// no se cortan, KpiCard con trend y sparkline. argv: out, caso.
import { writeFileSync } from 'node:fs'
import { Document, View, renderToBuffer } from '@react-pdf/renderer'
import { PdfPage, Text, KpiGrid, KpiCard, TeamCards } from '../../dist/index.js'

const out = process.argv[2]
const caso = process.argv[3]

const casos = {
  // mismas cifras con el mismo ancho si son tabulares (111 vs 888)
  tabular: () => (
    <View>
      <Text>111</Text>
      <Text>888</Text>
      <Text>{1861}</Text>
      <Text>1.861</Text>
      <Text>{1234567.891}</Text>
      <Text>Texto normal 111</Text>
    </View>
  ),
  etiquetas: () => (
    <View>
      <KpiGrid>
        {['Establecimientos educativos acompañados', 'Institucionalización de prácticas', 'Instituciones', 'Encuentros', 'Asistentes', 'Distritos'].map((label, i) => (
          <KpiCard key={i} value={1861 + i} label={label} detail="Institucionalización de las prácticas profesionalizantes en la región" columns={6} orientation="portrait" />
        ))}
      </KpiGrid>
      <TeamCards
        orientation="portrait"
        columns={4}
        members={[{ nombre: 'Nombre Larguísimo Apellidoextraordinariamentelargo', rol: 'Facilitador/a territorial de la región', stats: [
          { label: 'Establecimientos', value: 1234 }, { label: 'Instituciones', value: 22 }, { label: 'Encuentros', value: 3 }, { label: 'Asistentes totales', value: 4 }] }]}
      />
    </View>
  ),
  trend: () => (
    <KpiGrid>
      <KpiCard value={1861} label="Subió" columns={3} orientation="landscape" trend={{ value: 12, label: 'vs 2025' }} />
      <KpiCard value={1861} label="Bajó" columns={3} orientation="landscape" trend={{ value: -8.5, label: 'vs 2025' }} />
      <KpiCard value={1861} label="Igual" columns={3} orientation="landscape" trend={{ value: 0 }} />
    </KpiGrid>
  ),
  spark: () => (
    <KpiGrid>
      <KpiCard value={42} label="Con línea" columns={3} orientation="landscape" sparkline={[3, 5, 4, 9, 7, 12]} />
      <KpiCard value={42} label="Sin línea" columns={3} orientation="landscape" />
    </KpiGrid>
  ),
}

const Doc = () => (
  <Document>
    <PdfPage orientation={caso === 'trend' || caso === 'spark' ? 'landscape' : 'portrait'} header="firstPageOnly">
      {casos[caso]()}
    </PdfPage>
  </Document>
)
writeFileSync(out, await renderToBuffer(<Doc />))
