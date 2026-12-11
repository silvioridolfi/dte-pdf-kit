import type { ReactNode } from 'react'
import { View, Text as PdfText, Svg, Polygon, Rect, StyleSheet } from '@react-pdf/renderer'
import { A4_MM, colors, fontFamily, kpi, mm, pageMargins, type, weight } from './tokens.js'
import { ProgressBar, type ProgressBarVariant } from './ProgressBar.js'
import { Sparkline } from './Sparkline.js'
import { useOrientation } from './chart-common.js'
import { Text } from './Text.js'
import { textWidthFor, wrapLabel } from './text-metrics.js'
import { fontFor, formatNumber, toSafeNumber } from './numbers.js'

export type KpiVariant = 'navy' | 'magenta' | 'teal' | 'oro' | 'plata' | 'bronce'

/** Variación contra otro período: `value` es el porcentaje (12 = +12 %),
 * `label` lo que sigue ("vs 2025"). */
export type KpiTrend = { value: number; label?: string }

const VARIANT: Record<KpiVariant, { bg: string; accent: string; value: string }> = {
  navy: { bg: colors.cardBg, accent: colors.navy, value: colors.navy },
  magenta: { bg: colors.cardBg, accent: colors.magenta, value: colors.magenta },
  teal: { bg: colors.cardBg, accent: colors.teal, value: colors.navy },
  oro: { bg: colors.oroBg, accent: colors.oroAccent, value: colors.oroText },
  plata: { bg: colors.plataBg, accent: colors.plataAccent, value: colors.plataText },
  bronce: { bg: colors.bronceBg, accent: colors.bronceAccent, value: colors.bronceText },
}

const styles = StyleSheet.create({
  // alignItems: 'stretch' es el default de Yoga para flexDirection:
  // 'row', pero se deja explícito -- es lo que hace que todas las
  // tarjetas de una misma fila (envuelta por flexWrap) tomen el alto
  // de la más alta, sin tener que calcularlo a mano.
  grid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: 8, marginBottom: 4 },
  card: {
    position: 'relative',
    borderRadius: kpi.radius,
    paddingVertical: 7,
    paddingLeft: kpi.accentWidth + 7,
    paddingRight: 8,
    marginBottom: 8,
    overflow: 'hidden',
  },
  accent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: kpi.accentWidth },
  valueRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  detail: { marginTop: 2 },
  progressWrap: { marginTop: 5 },
  trendRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3 },
})

/** Fila de KpiCard que envuelve (flexWrap) con el espaciado estándar del
 * kit -- se le pasan los KpiCard ya con su `columns` elegido. */
export function KpiGrid({ children }: { children: ReactNode }) {
  return <View style={styles.grid}>{children}</View>
}

/** Ancho útil de la página (sin márgenes laterales), para estimar el
 * ancho interior de un KpiCard a partir de su `columns` -- KpiGrid no
 * tiene por qué conocer en qué página vive, así que esto es una
 * aproximación conservadora (asume que KpiGrid ocupa todo el ancho de
 * contenido), nunca puede hacer que `detail` se desborde. */
function usefulPageWidth(orientation: 'portrait' | 'landscape'): number {
  const widthMm = orientation === 'landscape' ? A4_MM.height : A4_MM.width
  return mm(widthMm) - 2 * pageMargins.side
}

function kpiInnerWidth(columns: 3 | 6, orientation: 'portrait' | 'landscape'): number {
  const outerWidth = usefulPageWidth(orientation) * (columns === 3 ? 0.31 : 0.15)
  return outerWidth - (kpi.accentWidth + 7) - 8
}

/** Triángulo ▲/▼ o raya (sin cambio) dibujado como forma: Encode Sans no
 * trae los glifos ▲▼ y caer a otra fuente rompería "solo Encode Sans". */
function TrendArrow({ direction, color }: { direction: 'up' | 'down' | 'flat'; color: string }) {
  return (
    <Svg width={7} height={6}>
      {direction === 'up' && <Polygon points="3.5,0.3 6.8,5.7 0.2,5.7" fill={color} />}
      {direction === 'down' && <Polygon points="0.2,0.3 6.8,0.3 3.5,5.7" fill={color} />}
      {direction === 'flat' && <Rect x={0.5} y={2.2} width={6} height={1.6} rx={0.8} fill={color} />}
    </Svg>
  )
}

/**
 * Tarjeta de indicador: franja de acento a la izquierda, número grande
 * y label chico debajo, con una barra de progreso opcional. `columns`
 * define tanto el ancho (grilla de 3 o de 6) como el tamaño del número,
 * para no tener que coordinar las dos cosas a mano en cada informe.
 *
 * Los números (`value` numérico) se formatean en es-AR (`1.861`) y se
 * dibujan con cifras tabulares. `label` y `detail` nunca se cortan con
 * "…": parten en renglones o, si hace falta, achican el cuerpo
 * (`wrapLabel`). `trend` suma una línea "▲ 12 % vs 2025" (verde si
 * sube, rojo si baja, gris si no cambia) y `sparkline` una línea
 * mínima sin ejes junto al número.
 */
export function KpiCard({
  value,
  label,
  columns,
  variant = 'navy',
  progress,
  progressVariant,
  detail,
  trend,
  sparkline,
  orientation: orientationProp,
}: {
  value: string | number
  label: string
  columns: 3 | 6
  variant?: KpiVariant
  progress?: number
  progressVariant?: ProgressBarVariant
  /** Línea chica de apoyo debajo del label (ej. "+3 vs. la etapa
   * anterior") -- envuelve en los renglones que haga falta. */
  detail?: string
  /** Variación contra otro período, ej. `{ value: 12, label: 'vs 2025' }`. */
  trend?: KpiTrend
  /** Serie de números para una línea mínima sin ejes junto al valor. */
  sparkline?: number[]
  /** Para estimar cuánto entra en `label`/`detail` sin desbordar --
   * KpiCard no sabe en qué orientación de página vive, así que hay que
   * decírselo si el informe es apaisado -- si no se pasa, usa la de la
   * `PdfPage` que lo contiene. */
  orientation?: 'portrait' | 'landscape'
}) {
  const orientation = useOrientation(orientationProp)
  const palette = VARIANT[variant]
  const width = columns === 3 ? '31%' : '15%'
  const valueFontSize = columns === 3 ? 23 : 17
  const safeValue = typeof value === 'number' ? formatNumber(value) : value
  const safeProgress = progress === undefined ? undefined : toSafeNumber(progress)
  const inner = kpiInnerWidth(columns, orientation)

  const labelFit = wrapLabel(label, inner, { size: 7.5, weight: weight.medium }, { maxLines: 2, minSize: 6 })
  const detailFit = detail
    ? wrapLabel(detail, inner, { size: type.label.fontSize, weight: weight.medium }, { maxLines: 3, minSize: 5.5 })
    : { lines: [] as string[], size: type.label.fontSize }

  const spark = sparkline && sparkline.length >= 2 ? sparkline : undefined
  const sparkWidth = Math.min(64, inner * 0.45)
  const sparkInline = spark !== undefined && textWidthFor(safeValue, { size: valueFontSize, weight: weight.extraBold }) + 8 + sparkWidth <= inner

  let trendInfo: { text: string; color: string; direction: 'up' | 'down' | 'flat' } | undefined
  if (trend) {
    const v = toSafeNumber(trend.value)
    const direction = v > 0 ? 'up' : v < 0 ? 'down' : 'flat'
    trendInfo = {
      text: `${v > 0 ? '+' : v < 0 ? '-' : ''}${formatNumber(Math.abs(v), { maxDecimals: 1 })} %`,
      color: direction === 'up' ? colors.successText : direction === 'down' ? colors.danger : colors.textMuted,
      direction,
    }
  }
  const trendLabelFit = trend?.label
    ? wrapLabel(trend.label, inner - 14, { size: 7, weight: weight.medium }, { maxLines: 2, minSize: 5.5 })
    : undefined

  const valueNode = (
    <PdfText style={{ fontFamily: fontFor(safeValue), fontWeight: weight.extraBold, fontSize: valueFontSize, color: palette.value }}>
      {safeValue}
    </PdfText>
  )

  return (
    <View style={[styles.card, { backgroundColor: palette.bg, width }]}>
      <View style={[styles.accent, { backgroundColor: palette.accent }]} />
      {sparkInline ? (
        <View style={styles.valueRow}>
          {valueNode}
          <Sparkline values={spark} width={sparkWidth} height={20} color={palette.accent} />
        </View>
      ) : (
        valueNode
      )}
      {spark && !sparkInline && (
        <View style={{ marginTop: 2 }}>
          <Sparkline values={spark} width={inner} height={16} color={palette.accent} />
        </View>
      )}
      <View style={{ marginTop: 2 }}>
        <Text style={{ fontFamily, fontWeight: weight.medium, fontSize: labelFit.size, color: colors.textSecondary }}>
          {labelFit.lines.join('\n')}
        </Text>
      </View>
      {trendInfo && (
        <View style={styles.trendRow}>
          <TrendArrow direction={trendInfo.direction} color={trendInfo.color} />
          <PdfText style={{ fontFamily: fontFor(trendInfo.text), fontWeight: weight.bold, fontSize: 7.5, color: trendInfo.color }}>
            {trendInfo.text}
          </PdfText>
          {trendLabelFit && trendLabelFit.lines.length > 0 && (
            <View style={{ flexShrink: 1 }}>
              <Text style={{ fontFamily, fontWeight: weight.medium, fontSize: trendLabelFit.size, color: colors.textMuted }}>
                {trendLabelFit.lines.join('\n')}
              </Text>
            </View>
          )}
        </View>
      )}
      {detailFit.lines.length > 0 && (
        <Text style={[type.label, styles.detail, { color: colors.textMuted, fontSize: detailFit.size }]}>
          {detailFit.lines.join('\n')}
        </Text>
      )}
      {safeProgress !== undefined && (
        <View style={styles.progressWrap}>
          <ProgressBar value={safeProgress} variant={progressVariant ?? (variant === 'oro' || variant === 'plata' || variant === 'bronce' ? 'navy' : variant)} />
        </View>
      )}
    </View>
  )
}
