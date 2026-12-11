import type { ReactNode } from 'react'
import { Page, View, Svg, Rect, Circle, Image } from '@react-pdf/renderer'
import {
  A4_MM,
  FOOTER_LOGO_RATIO,
  HERO_LOGO_WHITE_RATIO,
  colors,
  fontFamily,
  mm,
  presentation,
} from './tokens.js'
import { BrandGradientDef } from './gradient.js'
import { FOOTER_LOGO_DATA_URL, HERO_LOGO_WHITE_DATA_URL } from './generated-assets.js'
import { textWidth } from './text-metrics.js'
import { formatNumber, isNumericText } from './numbers.js'

/** `"gradient"` (default): hoja a sangre con el degradé de marca.
 * `"light"`: fondo blanco con una banda de color arriba -- para
 * imprimir con menos tinta. */
export type PresentationVariant = 'gradient' | 'light'
export type PresentationOrientation = 'portrait' | 'landscape'

/** Tamaño de una hoja A4 en puntos, en la orientación pedida. */
export function pageSize(orientation: PresentationOrientation): { width: number; height: number } {
  const landscape = orientation === 'landscape'
  return {
    width: mm(landscape ? A4_MM.height : A4_MM.width),
    height: mm(landscape ? A4_MM.width : A4_MM.height),
  }
}

/** Texto/valor que se muestra: los números se formatean en es-AR
 * (`1.861`; NaN e infinitos -> 0), los strings van tal cual. */
export function displayValue(value: string | number | undefined | null): string {
  if (value === undefined || value === null) return ''
  return typeof value === 'number' ? formatNumber(value) : value
}

/** El mayor tamaño de `sizes` (de mayor a menor) con el que `text`
 * entra en `maxWidth`; si no entra ni con el más chico, el más chico. */
export function fitFontSize(text: string, maxWidth: number, sizes: number[], weight: number): number {
  for (const size of sizes) {
    if (textWidth(text, { size, weight, tabular: isNumericText(text) }) <= maxWidth) return size
  }
  return sizes[sizes.length - 1]
}

/** Logo institucional en blanco (para fondos de color). */
export function WhiteLogo({ height }: { height: number }) {
  // eslint-disable-next-line jsx-a11y/alt-text
  return <Image src={HERO_LOGO_WHITE_DATA_URL} style={{ height, width: height * HERO_LOGO_WHITE_RATIO }} />
}

/** Logo institucional en colores (para fondo blanco). */
export function ColorLogo({ height }: { height: number }) {
  // eslint-disable-next-line jsx-a11y/alt-text
  return <Image src={FOOTER_LOGO_DATA_URL} style={{ height, width: height * FOOTER_LOGO_RATIO }} />
}

/**
 * Hoja A4 sin márgenes ni pie, para las piezas de página completa
 * (portada, cifras, cierre). `variant="gradient"` pinta el degradé de
 * marca a sangre (con unos círculos translúcidos de adorno);
 * `variant="light"` deja la hoja blanca y pinta el degradé solo en una
 * banda arriba (`bandRatio` del alto). El contenido (`children`) se
 * ubica en una caja absoluta del tamaño exacto de la hoja, así que
 * nunca puede generar una hoja de más.
 */
export function FullPage({
  orientation,
  variant,
  bandRatio,
  children,
}: {
  orientation: PresentationOrientation
  variant: PresentationVariant
  bandRatio: number
  children: ReactNode
}) {
  const { width, height } = pageSize(orientation)
  const bgHeight = variant === 'gradient' ? height : height * bandRatio
  // Ojo: el Svg no puede ser más alto que la hoja -- @react-pdf/renderer
  // intenta partirlo entre páginas aunque sea `absolute` y termina
  // agregando hojas. mm(210) da 595,2756 contra los 595,28 reales de
  // A4: una diferencia de 0,004pt, que no se ve.
  const svgWidth = width
  const svgHeight = bgHeight

  return (
    <Page size="A4" orientation={orientation} style={{ padding: 0, fontFamily, backgroundColor: colors.white }}>
      <Svg width={svgWidth} height={svgHeight} style={{ position: 'absolute', top: 0, left: 0 }}>
        <BrandGradientDef id="presentationBg" width={svgWidth} height={svgHeight} />
        <Rect x={0} y={0} width={svgWidth} height={svgHeight} fill="url(#presentationBg)" />
        <Circle cx={svgWidth * 0.93} cy={bgHeight * 0.2} r={bgHeight * 0.55} fill={colors.white} fillOpacity={0.06} />
        <Circle cx={svgWidth * 0.78} cy={bgHeight * 1.02} r={bgHeight * 0.36} fill={colors.white} fillOpacity={0.05} />
      </Svg>
      <View style={{ position: 'absolute', top: 0, left: 0, width, height, padding: presentation.pagePadding }}>
        {children}
      </View>
    </Page>
  )
}

/** Barrita horizontal corta de acento (debajo de los títulos grandes). */
export function AccentRule({ color, width = mm(22) }: { color: string; width?: number }) {
  return <View style={{ width, height: 3, borderRadius: 1.5, backgroundColor: color }} />
}

/** Medidas de la ficha blanca donde van los logos de programa (`logo`). */
export const logoChip = { width: mm(30), maxHeight: mm(18), padding: 5 }

/**
 * Ficha blanca redondeada con un logo adentro (data URL o ruta de una
 * imagen, que pasa la app -- ej. el logo de un programa). Los logos
 * de programa vienen a color y no se leen sobre el degradé, por eso
 * van sobre blanco. El tamaño es fijo (`logoChip.width` x `height`),
 * así quien la usa puede reservarle lugar sin conocer la proporción
 * de la imagen; la imagen se ajusta adentro sin deformarse.
 */
export function LogoChip({ src, height }: { src: string; height: number }) {
  return (
    <View
      style={{
        width: logoChip.width,
        height,
        padding: logoChip.padding,
        backgroundColor: colors.white,
        borderRadius: presentation.cardRadius * 0.7,
        borderWidth: 0.75,
        borderColor: colors.border,
      }}
    >
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <Image src={src} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
    </View>
  )
}
