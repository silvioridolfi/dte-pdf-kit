// Pedido v0.7.0, puntos 2 y 3: HighlightList, Insight, íconos y
// ChartCard heredando la orientación de PdfPage. argv: out, caso.
import { writeFileSync } from 'node:fs'
import { Document, View, renderToBuffer } from '@react-pdf/renderer'
import {
  PdfPage, SectionTitle, HighlightList, Insight, Icon, ICON_NAMES, ChartCard, ChartGrid, HorizontalBarChart, KpiGrid, KpiCard,
} from '../../dist/index.js'

const out = process.argv[2]
const caso = process.argv[3]
const LARGA = 'Una frase destacada muy larga que ocupa varios renglones porque cuenta algo importante del año del equipo territorial y no puede cortarse nunca con puntos suspensivos'

const casos = {
  highlights: () => (
    <View>
      <HighlightList
        items={[
          { number: 1861, text: 'establecimientos acompañados durante el año', icon: 'place' },
          { number: '248', text: 'acciones realizadas en los doce distritos', icon: 'chart' },
          { number: '96', text: 'encuentros con equipos directivos y docentes', icon: 'calendar' },
          { number: '18.450', text: LARGA, icon: 'people' },
          { text: 'Sin número pero con ícono de engranaje', icon: 'gear' },
        ]}
      />
      <Insight>El 62 % de las acciones se concentra en tres distritos de la región.</Insight>
      <ChartCard title="Acciones por distrito" insight="Ensenada y Berisso suman más de la mitad de las acciones del año.">
        <HorizontalBarChart bars={[{ label: 'Ensenada', value: 120 }, { label: 'Berisso', value: 80 }]} />
      </ChartCard>
    </View>
  ),
  icons: () => (
    <View style={{ flexDirection: 'row', gap: 60, paddingTop: 20 }}>
      {ICON_NAMES.map((n) => (
        <Icon key={n} name={n} size={40} />
      ))}
    </View>
  ),
  half: () => (
    <View>
      <ChartGrid>
        <ChartCard title="TITULO_IZQ" size="half"><HorizontalBarChart bars={[{ label: 'A', value: 3 }]} /></ChartCard>
        <ChartCard title="TITULO_DER" size="half"><HorizontalBarChart bars={[{ label: 'B', value: 5 }]} /></ChartCard>
        <ChartCard title="TITULO_COMPLETO" size="full"><HorizontalBarChart bars={[{ label: 'C', value: 7 }]} /></ChartCard>
      </ChartGrid>
      <KpiGrid>
        <KpiCard value={1} label="KPI_UNO" columns={3} />
        <KpiCard value={2} label="KPI_DOS" columns={3} />
        <KpiCard value={3} label="KPI_TRES" columns={3} />
      </KpiGrid>
    </View>
  ),
}

const orientation = process.argv[4] ?? 'landscape'
writeFileSync(out, await renderToBuffer(
  <Document>
    <PdfPage orientation={orientation} header="firstPageOnly">
      <SectionTitle>Prueba</SectionTitle>
      {casos[caso]()}
    </PdfPage>
  </Document>,
))
