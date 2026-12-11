# Changelog

Formato libre, en español rioplatense, un bloque por versión (tag en
GitHub). No sigue semver estricto -- el paquete es de uso interno,
instalado por SHA o tag fijo.

## v0.7.1

Puntos 5 a 7 del pedido del informe anual. Todo es opcional: sin los
props nuevos, nada cambia.

- **Tema `tech`** (`theme="tech"`) en portada, apertura, cifras, cierre,
  anexo e índice, con su `variant="light"`; tokens `colors.tech*` y
  `gradientTech`; `themeTokens`.
- **Motivo vectorial** (`motif`: `dots`, `circuit`, `circles`, `none`)
  en lugar de los círculos grandes.
- **`SectionOpener icon`**, ficha de logo ancha (`logoFit="wide"`, 70 x
  14 mm) y slot `logo` también en `BigNumbersPage` y `ClosingPage`.
- **`AppendixOpener`** y **`TableOfContents`** con `nivel` 1/2/3 y anexos.
- **`PdfPage runningHead`**: encabezado corrido de texto, sin barra.
- Sigue pendiente (no pedido ahora): `TileMap`, `DataTable
  collapseRepeated`, tema `tech` en `KpiCard`/`TeamCards`/`Timeline`.

## v0.7.0

Pedido del informe anual "más tecnológico y profesional" (puntos 1 a 4).

- **Números:** `formatNumber`/`formatPercent` es-AR (separador de miles
  también en 4 dígitos, coma decimal); cifras tabulares (fuente
  derivada "Encode Sans Tabular", solo para textos numéricos); token
  `colors.successText` (#157A44, 4,99:1 sobre `cardBg`).
- **Sin "…":** `wrapLabel` (envuelve, achica hasta 75 % y, como último
  recurso, parte la palabra con guion) en `KpiCard`, `TeamCards`,
  `ChartCard`, aperturas, portada, línea de tiempo, etc.
- **`KpiCard`:** `trend` (▲/▼/— con color) y `sparkline`.
- **Piezas nuevas:** `HighlightList`, `Insight` (y `ChartCard
  insight`), `Icon`/`IconBadge` (chart, calendar, place, people, gear),
  `Sparkline`, `DonutChart`, `RankedBars`, `HeatGrid`, `ProgressRing`.
- **`DataTable`:** `groupBy`/`groupLabel`/`subtotal`, columnas
  `numeric`, `minRowsAtStart`/`minRowsAtEnd` (sin filas huérfanas);
  `SectionTitle` no queda solo al pie de una hoja.
- **Orientación heredada:** `ChartCard`/`KpiCard` toman la orientación
  de la `PdfPage` (dos `size="half"` en apaisado ya no dejan vacío el
  costado derecho).
- Cambia en informes existentes: `KpiCard` con valores >= 1000 se ve
  `1.861`; `detail`/rótulos largos ya no terminan en "…";
  `formatChartValue` agrupa los de 4 dígitos; `PorcentajeCell` usa coma
  decimal. `HorizontalBarChart labelLines` sigue truncando con "…" (por
  compatibilidad).

## v0.6.0

- Siete piezas nuevas para un informe anual "estilo presentación"
  (pedido del equipo de la Agenda Territorial), todas con la identidad
  DTE -- degradé de marca, Encode Sans, logos oficiales -- y sin
  tocar ninguna pieza existente:
  - `CoverPage`, `BigNumbersPage`, `ClosingPage`: hojas A4 a sangre,
    sin márgenes ni pie. Son una `<Page>` propia: van directo dentro
    de `<Document>`, no adentro de `PdfPage`.
  - `TableOfContents`, `SectionOpener`, `TeamCards`, `Timeline`:
    bloques que van adentro de un `PdfPage`. `SectionOpener` (banda
    con número + título + descripción y de 3 a 5 tarjetas de cifras)
    sigue en la misma hoja con una tabla o gráfico corto debajo.
  - `variant="light"` en `CoverPage`, `SectionOpener`,
    `BigNumbersPage` y `ClosingPage`: fondo blanco con banda de color
    arriba, para imprimir con menos tinta.
  - `CoverPage` y `SectionOpener` aceptan `logo` (opcional): el logo
    de un programa, que pasa la app, en una ficha blanca redondeada
    (el kit no embebe logos de programas).
  - `TableOfContents` recibe la hoja de cada sección ya calculada:
    `@react-pdf/renderer` no permite referenciar la hoja de otro
    elemento desde un `render`.
- **Corrección en `wrapText`:** cuando el texto no entraba en
  `maxLines` líneas, la última línea se cortaba en silencio, sin "…"
  (devolvía `truncated: true` pero las palabras sobrantes no se
  sumaban a la última línea antes de ajustarla, así que `fitText` no
  tenía nada que recortar). Ahora termina en "…". Afecta a lo que
  usa `wrapText`: el `detail` de `KpiCard`, el título de `ChartCard`
  y los rótulos de `BarChart`, solo cuando el texto es más largo que
  las líneas permitidas; un texto que entra no cambia.
- Tokens nuevos: `presentation` (márgenes de hoja completa, radio y
  padding de tarjetas, tamaños `display*` para cifras y títulos
  grandes). Helpers exportados: `pageSize`, `fitFontSize`,
  `displayValue`.
- Capturas de cada pieza en `docs/screenshots/` y script
  `scripts/build-docs-screenshots.mjs` para regenerarlas.

## v0.5.6

- `PdfPage`: nuevo valor `header="firstPageOnlyCompact"` -- como
  `"firstPageOnly"` (sin barra en ninguna hoja) pero con margen
  superior de 10mm en las hojas 2+ (`pageMargins.continuationTopCompact`)
  y margen inferior de 24mm en TODAS las hojas
  (`pageMargins.bottomCompact`, 4mm sobre el pie de 20mm). La hoja 1
  conserva los 17mm de arriba (el eyebrow de `ReportHero` queda en la
  misma posición que en v0.5.5). Gana ~11mm por hoja en informes
  largos. Pedido por la Agenda Territorial. `"firstPageOnly"` y los
  demás modos no cambian. Tokens nuevos en `src/tokens.ts`.

## v0.5.5

- `PdfPage`: nuevo valor `header="firstPageOnly"` -- sin la barra
  fina en NINGUNA hoja (ni la 1 ni las siguientes) y con el margen
  superior chico (17mm, `pageMargins.firstPageTopNoHeader`) también
  en todas, sin el `ContinuationTopSpacer` que `"afterFirstPage"` usa
  para reponer el margen grande en las hojas 2+ (acá no hace falta
  reponer nada, nunca hubo barra que compensar). Pedido por la Agenda
  Territorial para informes con `ReportHero` que no necesitan la
  banda fina de continuación en absoluto. `"always"`, `"afterFirstPage"`
  y `"never"` no cambian.

## v0.5.4

- **Importante, rompía el build de cualquier app que lo consuma
  desde una ruta server-only de Next.js (Route Handlers, Server
  Components):** importar *cualquier cosa* del paquete (aunque el
  reporte no usara `StackedBar`/`ColumnChart`/`ChartCard`) crasheaba
  con `"createContext is not a function"`, o directamente no
  importaba, bajo la condición de resolución `"react-server"` que
  usan esos entornos -- el build de React para ahí no tiene
  `createContext`/`useContext`, y `chart-common.ts` los usaba con un
  `import { createContext, useContext } from 'react'` a nivel de
  módulo, además de crear el `Context` de `ChartCard` al cargar el
  módulo (`export const ChartCardWidthContext = createContext(null)`).
  Encontrado al actualizar bitacora-pp a v0.5.3. Corregido con un
  import de namespace (`import * as React from 'react'`) -- nunca
  falla por una propiedad que falte -- y creando el `Context` recién
  la primera vez que hace falta (al renderizar `ChartCard` o llamar
  `useChartCardWidth`), nunca al cargar el módulo.

## v0.5.3

- `PdfPage`: el margen superior de la hoja 1 pasa de 29 a 17 mm con
  `header="afterFirstPage"`; los informes con `ReportHero` arrancan
  más arriba. Puede cambiar dónde cae algún corte de hoja. Las hojas
  2 en adelante conservan los 29 mm y la barra fina, igual que antes;
  los demás modos de header (`"always"`, `"never"`) no cambian.
- Documentación: aclarado en el README de `HorizontalBarChart` que el
  corte de rótulos largos con "…" solo se activa si se pasa
  `labelLines` (1 o 2) -- sin esa prop, el rótulo se dibuja tal cual,
  sin truncar, por compatibilidad hacia atrás. Agregado un ejemplo
  corto con `labelLines={1}`.

## v0.5.2

- `HorizontalBarChart`: el corte de un rótulo largo con `labelLines`
  truncaba contra `labelWidth` a secas, dejándolo pegado justo donde
  arranca la barra (bug reportado al usar v0.5.1 en la agenda). Ahora
  trunca/envuelve contra `labelWidth - LABEL_BAR_GAP` (4pt), dejando
  siempre un hueco visible antes de la barra.

## v0.5.1

- `ColumnChart`: una columna (modo `stacked`) o una serie (modo
  `overlay`) en 0 ya no muestra el número "0" encima.
- `ColumnChart`: con valores de entrada enteros, el eje Y nunca baja
  de paso 1 (antes podía mostrar pasos fraccionarios como 0,5 con un
  máximo chico).
- `wrapText` (`text-metrics.ts`): una palabra que no entraba ni sola
  en el ancho disponible se dejaba sin truncar y sin "…" -- afectaba a
  `HorizontalBarChart` con `labelLines={2}`, y también a
  `KpiCard.detail` y al título de `ChartCard`, que usan el mismo
  helper.

## v0.5.0

- Contraste de tokens: `textMuted` y `distritoText` recalculados para
  cumplir 4,5:1 contra sus fondos reales; nuevo `colors.neutral` para
  "Otras"/agregados en gráficos.
- `PdfPage` con `header="afterFirstPage"`: la barra fina del header ya
  no deja texto extraíble en la hoja 1 (antes la tapaba con un
  rectángulo blanco, pero el texto seguía ahí).
- Medición real de texto (`text-metrics.ts`, con `fontkit`) para los
  componentes de gráficos -- nunca por cantidad de caracteres.
- Componentes de gráficos nuevos: `StackedBar`, `ColumnChart`,
  `ChartCard`/`ChartGrid`; `HorizontalBarChart` extendido (`color`,
  `sortBy`, `maxItems`/"Otras", `labelLines`, `max`) compatible hacia
  atrás; `KpiCard` con `detail`.
- Saneamiento de números (`toSafeNumber`/`toSafeChartNumber`) en los
  componentes existentes y en los gráficos nuevos.
