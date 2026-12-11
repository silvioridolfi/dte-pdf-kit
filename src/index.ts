/**
 * dte-pdf-kit
 *
 * Kit de diseño PDF del DTE para @react-pdf/renderer -- tokens,
 * tipografía y componentes reutilizables entre apps con identidad DTE.
 * Cualquier informe PDF se arma SOLO con lo que exporta este módulo:
 * ningún informe define su propio color, tamaño de fuente, degradé de
 * header/footer o estilo de tabla. Si hace falta algo que el kit no
 * tiene todavía, se agrega ACÁ (versión nueva del paquete), nunca
 * copiado y pegado adentro de la app que lo consume.
 *
 * Ver README.md ("Cómo agregar un reporte nuevo") para el ejemplo
 * completo.
 */

export * from './tokens.js'
export * from './numbers.js'
export * from './fonts.js'
export * from './gradient.js'
export * from './Text.js'
export * from './PdfPage.js'
export * from './ReportHero.js'
export * from './ReportTitle.js'
export * from './SectionTitle.js'
export * from './KpiCard.js'
export * from './ProgressBar.js'
export * from './StatusChips.js'
export * from './DataTable.js'
export * from './cells.js'
export * from './BarChart.js'
export * from './Note.js'
export * from './text-metrics.js'
export * from './chart-common.js'
export * from './ChartCard.js'
export * from './StackedBar.js'
export * from './ColumnChart.js'
export * from './presentation.js'
export * from './CoverPage.js'
export * from './TableOfContents.js'
export * from './SectionOpener.js'
export * from './BigNumbersPage.js'
export * from './TeamCards.js'
export * from './Timeline.js'
export * from './ClosingPage.js'
export * from './Sparkline.js'
export * from './icons.js'
export * from './Insight.js'
export * from './HighlightList.js'
export * from './chart-shapes.js'
export * from './DonutChart.js'
export * from './RankedBars.js'
export * from './HeatGrid.js'
export * from './ProgressRing.js'
export * from './motif.js'
export * from './AppendixOpener.js'
