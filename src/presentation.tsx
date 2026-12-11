import type { ReactNode } from 'react'
import { Page, View, Svg, Rect, Image } from '@react-pdf/renderer'
import {
  A4_MM,
  FOOTER_LOGO_RATIO,
  HERO_LOGO_WHITE_RATIO,
  colors,
  fontFamily,
  gradientBrand,
  gradientTech,
  mm,
  presentation,
} from './tokens.js'
import { Motif, type PresentationMotif } from './motif.js'
import { BrandGradientDef } from './gradient.js'
import { FOOTER_LOGO_DATA_URL, HERO_LOGO_WHITE_DATA_URL } from './generated-assets.js'
import { textWidth } from './text-metrics.js'
import { formatNumber, isNumericText } from './numbers.js'

/** `"gradient"` (default): hoja a sangre con el degradé de marca.
 * `"light"`: fondo blanco con una banda de color arriba -- para
 * imprimir con menos tinta. */
export type PresentationVariant = 'gradient' | 'light'
export type PresentationOrientation = 'portrait' | 'landscape'
/** `"brand"` (default): degradé de marca del DTE. `"tech"`: azul noche,
 * cian y violeta; el rosa solo como acento puntual. */
export type PresentationTheme = 'brand' | 'tech'
/** Proporción de la imagen de la ficha de logo: `"square"` (30 x 18 mm,
 * default) o `"wide"` (70 x 14 mm, para logos tipo banner). */
export type LogoFit = 'square' | 'wide'

/** Colores y motivo por defecto de cada tema. `onDark`: acento y texto
 * secundario sobre el degradé; `onWhite`: acento sobre fondo blanco
 * (la variante `light` y las piezas que van dentro de `PdfPage`). */
export function themeTokens(theme: PresentationTheme = 'brand') {
  if (theme === 'tech') {
    return {
      gradient: gradientTech.stops,
      accentOnDark: colors.techCyan,
      subOnDark: colors.techCyanSoft,
      accentOnWhite: colors.techCyanText,
      numberOnWhite: colors.techVioletText,
      defaultMotif: 'dots' as PresentationMotif,
    }
  }
  return {
    gradient: gradientBrand.stops,
    accentOnDark: colors.skyLight,
    subOnDark: colors.skyLight,
    accentOnWhite: colors.magenta,
    numberOnWhite: colors.magenta,
    defaultMotif: 'circles' as PresentationMotif,
  }
}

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
  theme = 'brand',
  motif,
  children,
}: {
  orientation: PresentationOrientation
  variant: PresentationVariant
  bandRatio: number
  theme?: PresentationTheme
  /** Por defecto `circles` en `brand` y `dots` en `tech`. */
  motif?: PresentationMotif
  children: ReactNode
}) {
  const t = themeTokens(theme)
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
        <BrandGradientDef id="presentationBg" width={svgWidth} height={svgHeight} stops={t.gradient} />
        <Rect x={0} y={0} width={svgWidth} height={svgHeight} fill="url(#presentationBg)" />
        <Motif motif={motif ?? t.defaultMotif} width={svgWidth} height={bgHeight} />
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

/** Medidas de la ficha blanca donde van los logos de programa (`logo`)
 * en su versión `square` (la de siempre). Para `wide` ver `logoChipSize`. */
export const logoChip = { width: mm(30), maxHeight: mm(18), padding: 5 }

/** Ancho y alto máximo de la ficha según `fit`. `maxWidth` (opcional)
 * acota el ancho en hojas angostas, achicando el alto en proporción. */
export function logoChipSize(fit: LogoFit = 'square', maxWidth?: number): { width: number; maxHeight: number } {
  const base = presentation.logoChip[fit]
  if (maxWidth === undefined || maxWidth >= base.width) return { width: base.width, maxHeight: base.maxHeight }
  return { width: maxWidth, maxHeight: base.maxHeight * (maxWidth / base.width) }
}

/**
 * Ficha blanca redondeada con un logo adentro (data URL o ruta de una
 * imagen, que pasa la app -- ej. el logo de un programa). Los logos
 * de programa vienen a color y no se leen sobre el degradé, por eso
 * van sobre blanco. El tamaño es fijo (`logoChip.width` x `height`),
 * así quien la usa puede reservarle lugar sin conocer la proporción
 * de la imagen; la imagen se ajusta adentro sin deformarse.
 */
export function LogoChip({ src, height, fit = 'square', width }: { src: string; height: number; fit?: LogoFit; width?: number }) {
  return (
    <View
      style={{
        width: width ?? logoChipSize(fit).width,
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
