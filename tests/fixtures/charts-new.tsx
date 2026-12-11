// Pedido v0.7.0, punto 3: DonutChart, RankedBars, HeatGrid, ProgressRing.
import { writeFileSync } from 'node:fs'
import { Document, View, renderToBuffer } from '@react-pdf/renderer'
import { PdfPage, SectionTitle, ChartCard, ChartGrid, DonutChart, RankedBars, HeatGrid, ProgressRing } from '../../dist/index.js'

const out = process.argv[2]
const caso = process.argv[3]
const LARGO = 'Distrito con un nombre larguísimo que no debe cortarse con puntos suspensivos jamás'

const casos = {
  todo: () => (
    <View>
      <ChartGrid>
        <ChartCard title="Distribución por nivel" size="half">
          <DonutChart slices={[{ label: 'Primaria', value: 1240 }, { label: 'Secundaria', value: 860 }, { label: LARGO, value: 300 }, { label: 'Inicial', value: 150 }]} />
        </ChartCard>
        <ChartCard title="Ranking de distritos" size="half" insight="La Plata lidera con holgura.">
          <RankedBars items={[{ label: 'Berisso', value: 80 }, { label: 'La Plata', value: 1500 }, { label: LARGO, value: 420 }, { label: 'Ensenada', value: 99 }]} maxItems={4} />
        </ChartCard>
        <ChartCard title="Actividad por mes y nivel" size="full">
          <HeatGrid rows={['Primaria', 'Secundaria', LARGO]} columns={['Mar', 'Abr', 'May', 'Jun']} values={[[1, 5, 9, 12], [0, 3, null, 7], [20, 2, 4, 1861]]} />
        </ChartCard>
      </ChartGrid>
      <View style={{ flexDirection: 'row', gap: 20 }}>
        <ProgressRing value={72} label="Metas cumplidas" />
        <ProgressRing value={150} label="Valor fuera de rango muy largo para el anillo" color="#1B2A4A" />
        <ProgressRing value={0} label="Cero" />
      </View>
    </View>
  ),
  vacios: () => (
    <View>
      <DonutChart slices={[]} emptyText="DONUT_VACIO" />
      <RankedBars items={[{ label: 'a', value: 0 }]} emptyText="RANK_VACIO" />
      <HeatGrid rows={['a']} columns={['b']} values={[[null]]} emptyText="HEAT_VACIO" />
      <DonutChart slices={[{ label: 'Único', value: 5 }]} />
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
