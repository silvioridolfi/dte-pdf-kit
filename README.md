# dte-pdf-kit

Kit de diseño PDF del DTE para [`@react-pdf/renderer`](https://react-pdf.org/):
tokens, tipografía y componentes reutilizables entre apps con identidad
DTE (navy / magenta / teal, header con el degradé de marca, footer con
el logo institucional, Encode Sans embebida). Cualquier informe PDF se
arma **solo** con lo que exporta este paquete -- ningún informe define
su propio color, tamaño de fuente, degradé de header/footer o estilo
de tabla. Si hace falta algo que el kit no tiene todavía, se agrega
**acá** (versión nueva del paquete), nunca copiado y pegado adentro de
la app que lo consume.

## Instalación

El repo es público y el paquete se instala por HTTPS fijado por tag:

```json
"dte-pdf-kit": "git+https://github.com/silvioridolfi/dte-pdf-kit.git#v0.5.0"
```

en el `package.json` (nunca SSH ni el atajo `github:`, que pnpm
reescribe al agregarlo). Con pnpm 10 o posterior hay que permitir su
build: en `pnpm-workspace.yaml`,

```yaml
onlyBuiltDependencies: [dte-pdf-kit] # pnpm 10
```

o `allowBuilds` con la clave
`dte-pdf-kit@git+https://github.com/silvioridolfi/dte-pdf-kit.git`:
`true` (pnpm 12 -- verificado con pnpm 12.3.4).

`@react-pdf/renderer` y `react` son `peerDependencies` -- la app que
instala el kit ya los tiene como dependencias propias (16.x/19.x).

No hay paso de build manual: `npm install`/`pnpm install` dispara el
script `prepare` del paquete, que compila `dist/` solo (ver "Cómo
funciona el build" más abajo).

## Ejemplo mínimo de un reporte

```tsx
import { renderToBuffer } from '@react-pdf/renderer'
import { PdfPage, ReportTitle, SectionTitle, KpiCard, DataTable } from 'dte-pdf-kit'

type Alumno = { id: string; nombre: string; equipos: number }

function MiReportePDF({ alumnos }: { alumnos: Alumno[] }) {
  return (
    <PdfPage>
      <ReportTitle
        eyebrow="GRUPO 1"
        title="Informe de cierre"
        meta={[
          { label: 'Período', value: 'Marzo - Noviembre 2026' },
          { label: 'Generado', value: '16/11/2026' },
        ]}
      />

      <SectionTitle>Resumen</SectionTitle>
      <KpiCard value={alumnos.length} label="Alumnos" columns={3} variant="navy" />

      <SectionTitle>Detalle por alumno</SectionTitle>
      <DataTable
        columns={[
          { key: 'nombre', header: 'Alumno', width: '70%' },
          { key: 'equipos', header: 'Equipos', width: '30%', align: 'right', render: (a) => <>{a.equipos}</> },
        ]}
        rows={alumnos}
        keyFor={(a) => a.id}
      />
    </PdfPage>
  )
}

const buffer = await renderToBuffer(<MiReportePDF alumnos={alumnos} />)
```

Un informe de varias páginas es simplemente más de un `<PdfPage>`
dentro del documento `<Document>` de `@react-pdf/renderer`; el header
y el footer institucionales se repiten solos en cada uno.

## Componentes

### Tokens (`tokens.ts`)

Única fuente de verdad para colores, tipografía y medidas. No
hardcodear ningún valor de diseño fuera de acá.

- `colors` -- paleta completa (navyDeep `#033650`, navy `#06466E`,
  magenta `#CD1E6D`, teal `#17A8C6`, fondos, bordes, texto, oro/plata/
  bronce, semáforo success/warning/danger). `textMuted` y
  `distritoText` están pensados para cumplir 4,5:1 de contraste contra
  sus fondos reales (ver el comentario arriba de `colors` en
  `tokens.ts` para los números exactos y la fórmula WCAG usada);
  `neutral` (`#7B8794`, 3,66:1 sobre blanco) es el color fijo de
  "Otras"/agregados en los gráficos, no un color de texto.
- `fontFamily` -- `'Encode Sans'`.
- `weight` -- `light` (300) a `extraBold` (800).
- `type` -- estilos de texto listos (`h1`, `h2`, `body`, `label`,
  `cardTitle` -- título de `ChartCard`, bold 9pt).
- `pageMargins`, `header`, `footer`, `kpi`, `chartCard`,
  `titleDividerWidth` -- medidas de layout, ya en puntos.
- `chartPalette` -- 5 colores para series de gráficos (navy, magenta,
  teal, skyLight, navyDeep, en ese orden); `chartColor(índice)` la
  recorre y, desde la 6ª serie, repite el ciclo aclarado 60% con
  `tint()`. **Se recomienda un máximo de 4 series** por gráfico --
  navy y navyDeep tienen muy poco contraste entre sí (1,28:1); la 5ª
  es el último recurso. `chartContour(color)`/`chartNeedsContour(color)`
  dan el contorno de 0,5pt que los componentes de gráficos agregan
  solos a `skyLight` y a los colores del segundo ciclo en adelante
  (contraste insuficiente como para depender solo del color).
- `mm(value)` -- convierte milímetros a puntos.
- `A4_MM` -- `{ width: 210, height: 297 }`.
- `gradientBrand` -- el único degradé del kit: navyDeep -> navy (45%)
  -> magenta, a 135° (convención CSS). `gradientLineCoords(width,
  height, angleDeg?)` calcula las coordenadas `userSpaceOnUse` que
  reproducen ese ángulo en un `<Svg>` de cualquier relación de
  aspecto (el degradé por defecto de SVG no da el mismo ángulo que
  uno de CSS en una caja que no es cuadrada). `BrandGradientDef({ id,
  width, height })` arma el `<Defs><LinearGradient>...` listo para
  usar -- es lo que usan `PdfPage`, `ReportTitle` y `SectionTitle`
  internamente, y lo que usa cualquier componente nuevo que necesite
  el mismo degradé.

### `PdfPage`

Página A4 con el header (degradé de marca del DTE, "DTE" + nombre de
la dirección) y el footer institucional fijos. Es el único lugar
donde un reporte nuevo toca `<Page>` -- todo lo demás va adentro.

```ts
PdfPage({
  children: ReactNode,
  orientation?: 'portrait' | 'landscape',   // default 'portrait'
  headerTitle?: string,                      // default 'Dirección de Tecnología Educativa'
  headerSubtitle?: string,                   // default 'Prácticas Educativas en Ambientes de Trabajo'
  header?: 'always' | 'afterFirstPage' | 'never' | 'firstPageOnly' | 'firstPageOnlyCompact',   // default 'always'
  footerText?: string,                       // sin default -- ver abajo
})
```

`headerTitle`/`headerSubtitle` permiten que otra app del DTE use su
propio nombre de dirección/programa en la banda del header sin tocar
el degradé, el logo ni la estructura.

`header` controla cuándo aparece la banda fina:

- `"always"` (default): en todas las hojas.
- `"afterFirstPage"`: a partir de la segunda. Un informe que arranca
  con `ReportHero` usa este modo -- la primera hoja ya tiene su propia
  banda grande, y de la segunda en adelante (si la tabla no entra en
  una sola hoja) vuelve la banda fina como encabezado de continuación.
  El margen superior de la hoja 1 achica a 17mm (sin la barra no hace
  falta reservarle los 29mm de siempre); las hojas 2+ siguen en 29mm.
- `"never"`: sin banda en ninguna hoja, pero reservando igual los
  29mm de margen superior en todas (para quien quiera ese aire sin la
  banda).
- `"firstPageOnly"`: sin banda en NINGUNA hoja (ni la 1 ni las
  siguientes) y con el margen superior chico (17mm) también en
  todas -- para un informe con `ReportHero` que no necesita la banda
  fina de continuación en absoluto (ni siquiera a partir de la hoja
  2), a diferencia de `"afterFirstPage"`.
- `"firstPageOnlyCompact"`: igual que `"firstPageOnly"` (sin banda en
  ninguna hoja) pero con márgenes más chicos para informes largos
  (tablas de decenas de filas): la hoja 1 conserva 17mm arriba (aire
  del banner de `ReportHero`), las hojas 2+ bajan a 10mm
  (`pageMargins.continuationTopCompact`), y el margen inferior de
  TODAS las hojas pasa de 28mm a 24mm (`pageMargins.bottomCompact`;
  el pie ocupa 20mm, quedan 4mm de aire). Gana ~11mm por hoja.
  `"firstPageOnly"` no cambia.

`footerText` cambia el pie institucional: sin pasarlo, el pie queda
como siempre (logo centrado + numeración). Con un valor, el pie pasa
a ser una sola fila -- texto a la izquierda, logo y numeración juntos
a la derecha -- pensada para los informes armados con `ReportHero`
(que ya no trae su propio pie, para que el logo no se repita en la
misma hoja). Ver "Reportes de una página o apaisados con ReportHero"
más abajo.

### `ReportHero`

Header grande para informes de **una sola página o apaisados** (ej.
un cronograma), como primer hijo de `<PdfPage>` en vez de
`ReportTitle`: banda con el degradé de marca, eyebrow + título en
blanco a la izquierda y el logo institucional en su versión blanca a
la derecha; debajo, una fila de datos y un aviso opcional.

```ts
ReportHero({
  eyebrow?: string,
  title: string,
  titleLines?: 1 | 2,                // default 1
  meta?: { label: string; value: string }[],
  notice?: string,
  orientation?: 'portrait' | 'landscape',   // default 'portrait' -- tiene que coincidir con el de <PdfPage>
})
```

No hay ningún valor por defecto propio de otro proyecto: `eyebrow`,
`titleLines`, `meta` y `notice` son opcionales y quedan en su default
o vacíos si no se pasan; `title` es obligatorio. Lo único fijo entre
apps es el degradé, el logo blanco y Encode Sans.

`title` tiene que entrar en `titleLines` líneas (1 por defecto, hasta
2) para el ancho disponible (igual que el H1 de `ReportTitle`) -- si
no entra, se trunca con "..." recién después de agotar esas líneas,
nunca antes ni superponiéndose al logo (la banda crece sola para darle
lugar real a la segunda línea cuando `titleLines={2}`).

> **`footerText` en `ReportHero` está deprecado.** `ReportHero` ya no
> renderiza su propio pie (duplicaba el logo institucional con el de
> `PdfPage`) -- si se sigue pasando, se ignora sin romper el build.
> Pasá `footerText` a `<PdfPage>` en su lugar, como en el patrón de
> abajo.

### Reportes de una página o apaisados con ReportHero

El patrón completo es `<PdfPage header="afterFirstPage" footerText="...">`
con `<ReportHero>` como primer hijo (sin `footerText`): la primera
hoja tiene solo la banda grande de `ReportHero` + el pie de una fila
de `PdfPage`; si el contenido no entra en una hoja, de la segunda en
adelante aparece la banda fina de `PdfPage` como encabezado, con el
mismo pie en todas.

**Vertical:**

```tsx
<PdfPage header="afterFirstPage" footerText="Mi App · Resumen semanal">
  <ReportHero
    title="Resumen semanal"
    meta={[{ label: 'Semana', value: '17 al 21 de noviembre' }]}
  />
  {/* ...el resto del informe */}
</PdfPage>
```

**Apaisado** (nota el mismo `orientation` en `PdfPage` y en `ReportHero`):

```tsx
<PdfPage
  orientation="landscape"
  header="afterFirstPage"
  footerText="Agenda Territorial · Cronograma de reparaciones e instalaciones"
>
  <ReportHero
    eyebrow="Región 1"
    title="Cronograma de reparaciones e instalaciones"
    orientation="landscape"
    meta={[
      { label: 'Distrito', value: 'Ensenada' },
      { label: 'Período', value: '18/11/2026 al 22/11/2026' },
      { label: 'Emitido', value: '17/11/2026' },
    ]}
    notice="el cronograma puede reprogramarse por disponibilidad de las escuelas."
  />
  {/* ...el resto del informe, ej. un <DataTable> largo */}
</PdfPage>
```

### `ReportTitle`

Bloque de título: etiqueta opcional ("GRUPO 1"), H1, chips de
metadata y una línea divisoria con un tramo del degradé de marca.

```ts
ReportTitle({
  eyebrow?: string,
  title: string,
  meta: { label: string; value: string }[],
  note?: string,
})
```

### `SectionTitle`

H2 de sección con la barrita vertical de degradé a la izquierda.

```ts
SectionTitle({ children: ReactNode })
```

### `KpiCard` / `KpiGrid`

Tarjeta de indicador (número grande + label + barra de progreso
opcional) y el contenedor que las hace envolver (`flexWrap`) con el
espaciado estándar.

```ts
KpiGrid({ children: ReactNode })

KpiCard({
  value: string | number,
  label: string,
  columns: 3 | 6,                 // también define el tamaño del número
  variant?: 'navy' | 'magenta' | 'teal' | 'oro' | 'plata' | 'bronce', // default 'navy'
  progress?: number,              // 0-100, si se quiere la barra
  progressVariant?: 'navy' | 'magenta' | 'teal',
  detail?: string,                // línea chica debajo del label; envuelve o achica, nunca "…"
  trend?: { value: number, label?: string }, // ▲ +12 % vs 2025 (verde), ▼ -8,5 % (rojo), — 0 % (gris)
  sparkline?: number[],           // línea mínima de la serie, al lado del número (o en su fila si no entra)
  orientation?: 'portrait' | 'landscape', // default: la de la PdfPage que la contiene
})
```

`value` numérico se formatea en es-AR (`1.861`) y, como todo número
del kit, se dibuja con cifras tabulares. `trend` dibuja la flecha como
forma vectorial (Encode Sans no tiene ▲▼); el verde del texto es el
token `colors.successText` (4,99:1 sobre `cardBg`), no `success`.

`KpiGrid` estira todas las tarjetas de una misma fila (la que envuelve
`flexWrap`) a la altura de la más alta -- es el `alignItems: 'stretch'`
por defecto de Yoga, no hace falta pedirlo.

Los valores numéricos (`value` cuando es `number`, `progress`) pasan
por `toSafeNumber` (ver "Números seguros" más abajo): un `NaN` o un
`Infinity` nunca terminan mostrándose literalmente en un informe.

### `ProgressBar`

Barra de progreso simple (track + relleno redondeado).

```ts
ProgressBar({
  value: number,                  // 0-100, se recorta solo
  variant?: 'navy' | 'magenta' | 'teal', // default 'navy'
  height?: number,                 // default 4
})
```

### `StatusChips`

Desglose por estado: barra apilada proporcional + un chip por estado
con su cantidad ("done"/"derived" rellenos, "pending" con acento
teal).

```ts
StatusChips({
  items: { key: string; label: string; count: number; kind: 'done' | 'derived' | 'pending' }[],
})
```

### `DataTable`

Tabla genérica: header navy con esquinas redondeadas (se repite solo
en cada página si la tabla no entra entera), filas con zebra clarito.
Cada columna define su propio render de celda. Cada columna tiene un
gutter horizontal fijo (no hay que pasarlo) para que el texto de una
celda no toque el de la siguiente.

```ts
DataTable<T>({
  columns: {
    key: string
    header: string
    width: number | string        // pt, o string en "%"
    align?: 'left' | 'center' | 'right'
    numeric?: boolean             // alinea a la derecha (encabezado incluido)
    render: (row: T) => ReactNode
  }[],
  rows: T[],
  keyFor: (row: T) => string,
  density?: 'default' | 'compact',   // default 'compact'
  groupBy?: (row: T) => string,      // filas CONSECUTIVAS con la misma clave -> fila de encabezado de grupo
  groupLabel?: (key: string, rows: T[]) => string,
  subtotal?: (rows: T[], key: string) => Record<string, ReactNode>, // { [column.key]: contenido }
  minRowsAtStart?: number,           // default 2
  minRowsAtEnd?: number,             // default 2
})
```

**Sin filas huérfanas.** Las primeras `minRowsAtStart` filas (con su
encabezado de grupo) y las últimas `minRowsAtEnd` (con su subtotal) se
pegan: la tabla arranca bajo su título si entran, y si no pasa entera a
la hoja siguiente; la última hoja nunca queda con una fila suelta, y un
encabezado de grupo nunca queda al pie sin su primera fila. Además,
`SectionTitle` no queda solo al pie de una hoja (necesita ~48pt de
contenido debajo). Con `groupBy`, la fila de subtotal lleva "Subtotal" en
la primera columna sin contenido propio.

`density="compact"` es el valor por defecto desde que existe el
gutter entre columnas -- filas más bajas que compensan el espacio
nuevo, para que agregar el gutter no aumente la cantidad de páginas de
una tabla larga. `"default"` es el alto de fila que tenía el kit antes
del gutter, por si una tabla puntual lo necesita más espaciada.

### Celdas (`cells.tsx`)

Celdas especiales para usar en el `render` de una columna de
`DataTable`:

- `DistritoPill({ children: string })` -- píldora celeste en
  mayúsculas, para un dato geográfico/categórico corto.
- `CantidadCell({ value: number; max: number })` -- número + mini
  barra proporcional al máximo de la tabla (alias: `EquiposCell`).
- `DestacarSiPositivoCell({ value: number })` -- magenta y negrita si
  es mayor a 0, apagado si es 0 (alias: `DerivCell`).
- `RankBadge({ rank: number })` -- círculo numerado (1° magenta, 2°
  navy, 3° teal, resto gris).
- `PorcentajeCell({ pct: number; umbral?: number })` -- porcentaje +
  mini barra, navy si llega al umbral (75% por defecto) o más,
  magenta si no (alias: `AsistenciaCell`).
- `PuntosCell({ total: number | string; detail?: string })` -- número
  grande + detalle chico opcional debajo.
- `Chips({ items: string[]; special?: string })` -- lista de chips,
  con una variante especial por nombre; `"--"` si está vacía (alias
  con la variante especial fija en "Asistencia perfecta":
  `InsigniaChips({ items: string[] })`).
- `TituloConDetalleCell({ titulo: string; detail?: string })` -- dos
  líneas: título en negrita y, debajo, un detalle chico en gris (ej.
  nombre de escuela + `` `CUE ${cue} · ${direccion}` ``).
  `DataTable` ya acepta cualquier `ReactNode` por celda, así que esto
  es solo el armado visual estándar del kit para ese caso.

### Gráficos

Todos dibujados a mano con primitivas de SVG -- `@react-pdf/renderer`
no trae un componente de gráficos. Comparten reglas: series como
`{ key, label, color? }` (color de `chartColor(índice)` si no viene),
números formateados con `formatNumber` (es-AR con separador de miles
también en 4 dígitos -- `1.861`, a diferencia de `Intl`; enteros si
toda la serie es entera) salvo que se pase `format`, `emptyText` ("Sin datos"
por defecto) cuando no hay datos o todos los valores son 0, y un ancho
resuelto con esta prioridad: `width` explícito > ancho interior de un
`ChartCard` que los contenga > ancho útil de página según
`orientation`/`size`. Los labels largos se truncan o envuelven siempre
con medición real de texto (`text-metrics.ts`), nunca estimando por
cantidad de caracteres.

#### `HorizontalBarChart`

Barras horizontales, para una comparación rápida de pocos valores (ej.
taller vs. territorio).

```ts
HorizontalBarChart({
  bars: { label: string; value: number; variant?: 'navy' | 'magenta' | 'teal'; color?: string }[],
  width?: number,       // default 460 (o el ancho resuelto si hay orientation/size/ChartCard)
  barHeight?: number,   // default 13
  gap?: number,         // default 9
  labelWidth?: number,  // default 92
  valueWidth?: number,  // default 36
  sortBy?: 'none' | 'value-desc' | 'value-asc', // default 'none', orden estable
  maxItems?: number,    // agrupa el resto en una barra "Otras" al final
  otherLabel?: string,  // default 'Otras'
  otherColor?: string,  // default colors.neutral
  labelLines?: 1 | 2,   // trunca o envuelve el label -- sin pasarlo, no se toca (compatible hacia atrás)
  max?: number,         // escala compartida -- sin pasarlo, usa el máximo de los valores mostrados
  orientation?: 'portrait' | 'landscape',
  size?: 'full' | 'half',
  format?: (n: number) => string,
  emptyText?: string,
})
```

Sin ninguno de los props nuevos, el resultado es idéntico al de antes
de la v0.5.0 -- los tres informes de bitacora-pp que ya lo usan no se
mueven ni un píxel.

**El corte de rótulos largos con "…" solo se activa si se pasa
`labelLines` (1 o 2).** Sin esa prop, el rótulo se dibuja tal cual
vino, sin truncar -- es el comportamiento de antes de la v0.5.0,
mantenido así a propósito para no mover ni un píxel los informes que
ya usaban el componente. Si un rótulo nuevo puede ser largo, hay que
pedir `labelLines` explícitamente:

```tsx
<HorizontalBarChart
  bars={[{ label: 'Prácticas Profesionalizantes', value: 42 }]}
  labelLines={1}
/>
```

| Portrait | Landscape |
| --- | --- |
| ![HorizontalBarChart en portrait](docs/screenshots/horizontal-bar-chart-portrait.png) | ![HorizontalBarChart en landscape](docs/screenshots/horizontal-bar-chart-landscape.png) |

#### `StackedBar`

Una barra de un solo total, segmentada, con la leyenda siempre debajo
(nunca al costado). Puntas redondeadas solo en los extremos externos
de la barra, nunca entre segmentos.

```ts
StackedBar({
  segments: { key: string; label: string; value: number; color?: string }[],
  legendValue?: 'value' | 'percent' | 'both' | 'none', // default 'both'
  gap?: number,          // default 1, entre segmentos
  barHeight?: number,    // default 18
  roundToTotal?: boolean, // redondea los % de la leyenda por "resto mayor" para que sumen 100
  width?: number,
  orientation?: 'portrait' | 'landscape',
  size?: 'full' | 'half',
  format?: (n: number) => string,
  emptyText?: string,
})
```

Un segmento en 0 aparece en la leyenda (ej. "Pendiente 0 (0%)") pero no
se dibuja en la barra, mientras algún otro segmento sea mayor a 0.

| Portrait | Landscape |
| --- | --- |
| ![StackedBar en portrait](docs/screenshots/stacked-bar-portrait.png) | ![StackedBar en landscape](docs/screenshots/stacked-bar-landscape.png) |

#### `ColumnChart`

Columnas apiladas (`mode="stacked"`, default) o superpuestas
(`mode="overlay"`) sobre un eje vertical con ticks "redondos" (pasos
de 1, 2 o 5 x 10ⁿ). Los labels del eje X se acomodan solos:
horizontales si entran, inclinados 45° si así entran, o inclinados con
salteo (conservando siempre el primero y el último) si ni así entran.

```ts
ColumnChart({
  series: { key: string; label: string; color?: string }[],
  data: { label: string; values: Record<string, number> }[],
  mode?: 'stacked' | 'overlay',  // default 'stacked'
  plotHeight?: number,            // default 118
  ticks?: number,                 // default 4
  showValues?: boolean,           // default true, solo si el número entra sin desbordar la columna
  showLegend?: boolean,           // default true
  summary?: string[],             // líneas en negrita debajo de la leyenda
  gap?: number,                   // default 2, espacio entre segmentos apilados (solo si el segmento mide >=10pt)
  overlayWidthRatio?: number,     // default 0.56, solo mode="overlay"
  overlayLabelSeries?: string,    // qué serie etiquetar en "overlay" -- default la última
  yLabel?: string,
  width?: number,
  orientation?: 'portrait' | 'landscape',
  size?: 'full' | 'half',
  format?: (n: number) => string,
  emptyText?: string,
})
```

`mode="overlay"` dibuja las series de atrás hacia adelante: la primera
al 100% del ancho de la columna, cada una siguiente a
`overlayWidthRatio` del ancho de la anterior, centrada -- cada una con
su propia altura (no se apilan). Recomendado para 2 o 3 series.

| Portrait | Landscape |
| --- | --- |
| ![ColumnChart en portrait](docs/screenshots/column-chart-portrait.png) | ![ColumnChart en landscape](docs/screenshots/column-chart-landscape.png) |

#### `ChartCard` / `ChartGrid`

Tarjeta contenedora para un gráfico (borde fino, mismo radio/padding
que `KpiCard`, título opcional) y la grilla que las hace envolver: dos
`size="half"` por fila, o una `size="full"` ocupando toda la fila.

```ts
ChartCard({
  title?: string,
  children: ReactNode,
  size?: 'full' | 'half',          // default 'full'
  orientation?: 'portrait' | 'landscape', // default: la de la PdfPage que la contiene
  insight?: string,                // frase de lectura debajo del gráfico (ver `Insight`)
})

ChartGrid({ children: ReactNode })
```

Un gráfico puesto adentro de un `ChartCard` sin `width`/`size`/
`orientation` propios toma el ancho interior de la tarjeta solo (vía
`useChartCardWidth()`, expuesto por si se escribe un gráfico nuevo).

```tsx
<ChartGrid>
  <ChartCard title="Taller vs. territorio por mes" size="half">
    <ColumnChart series={series} data={data} />
  </ChartCard>
  <ChartCard title="Distribución del total" size="half">
    <StackedBar segments={segments} />
  </ChartCard>
</ChartGrid>
```

| Portrait | Landscape |
| --- | --- |
| ![ChartCard/ChartGrid en portrait](docs/screenshots/chart-card-grid-portrait.png) | ![ChartCard/ChartGrid en landscape](docs/screenshots/chart-card-grid-landscape.png) |

### `Text` / `MultilineText`

`Text` propio del kit (alias `MultilineText`, mismo componente):
fija `fontFamily` siempre, sin dejarlo nunca a cargo de la herencia.
Si el contenido es un string con saltos de línea (`\n`), lo parte acá
mismo y arma cada línea como su propio nodo de texto, en vez de un
`\n` literal adentro de un mismo `<Text>` -- que es donde
`@react-pdf/renderer` puede re-resolver la fuente de la línea nueva
sin heredarla del padre y caer a Helvetica. Se usa en vez del `Text`
de `@react-pdf/renderer` para cualquier párrafo que pueda traer
saltos de línea (el `notice` de `ReportHero` y el cuerpo de `Note` ya
lo usan internamente).

```ts
Text({
  children: ReactNode,     // si es un string con '\n', se parte solo
  style?: Style | Style[],
})
```

### `Note`

Bloque de nota o párrafo final para el cierre de un informe
(aclaraciones, metodología, observaciones): título chico en
mayúsculas (opcional, `"Nota"` por defecto) + párrafo, con
`MultilineText` por debajo.

```ts
Note({
  title?: string,          // default 'Nota'
  children: string,        // puede traer '\n'
})
```

```tsx
<Note title="Nota metodológica">
  {'Las fechas se calculan según la disponibilidad de los equipos de técnicos.\nAnte un imprevisto, contactar a la coordinación regional.'}
</Note>
```

### Medición de texto (`text-metrics.ts`)

Mide el ancho real de un texto en Encode Sans (con `fontkit`, la misma
librería que usa `@react-pdf/renderer` para el shaping, sobre los
mismos TTF que registra `ensureFontsRegistered`) -- nunca por cantidad
de caracteres. La usan los componentes de gráficos para truncar labels
y decidir si rotan el eje X; cualquier componente nuevo que necesite
saber si un texto entra en un ancho dado debería usar esto, no
`texto.length * constante`.

```ts
type TextStyleSpec = { size: number; weight: number }

textWidth(text: string, style: TextStyleSpec): number
fitsInWidth(text: string, maxWidth: number, style: TextStyleSpec): boolean
fitText(text: string, maxWidth: number, style: TextStyleSpec): { text: string; truncated: boolean }
wrapText(text: string, maxWidth: number, style: TextStyleSpec, maxLines: number): { lines: string[]; truncated: boolean }
labelLayout(labels: string[], slotWidth: number, style: TextStyleSpec, opts?: { minGap?: number }): { rotation: 0 | 45; step: number; reservedHeight: number; reservedLeft: number }
```

`textWidth` coincide con el ancho que efectivamente dibuja
`@react-pdf/renderer` con menos de 0,01% de error (verificado
extrayendo los bounding boxes reales de un PDF generado, con
`pdftotext -bbox`, ver `tests/text-metrics.test.mjs`). La decisión de
wrap de Yoga dentro de un contenedor de ancho fijo tiene su propio
margen interno de hasta ~3% del ancho del texto -- `textWidth` siempre
sobrestima en el sentido seguro (trunca un poco antes de lo
estrictamente necesario, nunca se desborda).

#### `DonutChart`, `RankedBars`, `HeatGrid`, `ProgressRing`

Gráficos nuevos de v0.7.0. Mismas reglas comunes (`width`/`orientation`/
`size`, `format`, `emptyText`, ancho del `ChartCard` que los contenga);
ningún rótulo se corta con "…" y ninguno depende solo del color.

```ts
DonutChart({ slices: { label, value, color? }[], centerValue?, centerLabel?, format?, emptyText? })
// dona + leyenda con valor y porcentaje; en el centro, el total

RankedBars({ items: { label, value, detail? }[], maxItems?, highlightFirst?, format?, emptyText? })
// ranking ordenado de mayor a menor, primera fila en magenta (alternativa a un mapa)

HeatGrid({ rows: string[], columns: string[], values: (number | null)[][], color?, cellHeight?, format?, emptyText? })
// matriz de calor con el valor impreso en cada celda; null = sin dato

ProgressRing({ value, max?, label?, size?, color? })
// anillo de avance con el % en el centro
```

`ChartCard size="full"` ocupa todo el ancho útil, también en una hoja
apaisada: la orientación se hereda de la `PdfPage` (antes el default era
`'portrait'` y dos `size="half"` dejaban vacío el costado derecho).

### `HighlightList`, `Insight` e íconos

```ts
HighlightList({ items: { text: string, number?: string | number, icon?: IconName }[] })  // 3 a 5 (hasta 6) frases destacadas
Insight({ children: string, accent?: 'magenta' | 'navy' | 'teal' })   // nota de lectura con regla de color
Icon({ name: IconName, size?, color? }) / IconBadge(...)               // IconName = 'chart' | 'calendar' | 'place' | 'people' | 'gear'
Sparkline({ values: number[], width, height, color? })
```

### Números es-AR y cifras tabulares

`formatNumber`/`formatPercent` (en `numbers.ts`) agrupan SIEMPRE con
punto (`1.861`) y usan coma decimal. Todo texto que sea solo un número
(`"1.861"`, `"12 %"`) se dibuja con **Encode Sans Tabular**, un
subconjunto derivado de Encode Sans (mismas formas, cifras de ancho
fijo, `scripts/make-tabular-fonts.py`) para que las columnas de números
se alineen; `pdffonts` sigue mostrando solo Encode Sans. Las etiquetas
de ejes/valores dentro de los SVG de los gráficos siguen en cifras
proporcionales.

### Números seguros (`numbers.ts`)

```ts
toSafeNumber(value: unknown): number       // NaN/Infinity/-Infinity/null/undefined -> 0, negativos válidos se conservan
toSafeChartNumber(value: unknown): number  // además recorta negativos a 0
```

`toSafeNumber` es lo que usan los componentes existentes (`ProgressBar`,
`StatusChips`, `CantidadCell`, `PorcentajeCell`,
`DestacarSiPositivoCell`, `PuntosCell`, `RankBadge`, `KpiCard`) para
nunca terminar mostrando literalmente `"NaN"`/`"Infinity"` en un
informe, conservando un negativo válido (puede tener sentido, ej. una
diferencia contra la etapa anterior). `toSafeChartNumber` es lo que
usan los componentes de gráficos (`StackedBar`, `HorizontalBarChart`,
`ColumnChart`), donde un valor negativo no tiene una representación
razonable en una barra o columna.

### Fuentes (`fonts.ts`)

`ensureFontsRegistered()` registra Encode Sans (300 a 800) una sola
vez por proceso y desactiva la hyphenation automática de
`@react-pdf/renderer`. Se llama sola al importar `PdfPage` -- un
reporte normal no necesita invocarla a mano.

## Informe anual: piezas "estilo presentación"

Siete piezas para que un informe largo (el informe anual del equipo)
se vea como una presentación institucional -- portada, índice, una
apertura por sección con cifras grandes, hoja de equipo, mes a mes y
cierre -- y recién después las tablas de detalle. Todo con la
identidad DTE (degradé de marca, Encode Sans, logos oficiales); no
cambia ninguna pieza existente.

**Dos tipos de pieza:**

- **Hojas completas** (`CoverPage`, `BigNumbersPage`, `ClosingPage`):
  son una `<Page>` A4 a sangre, sin márgenes ni pie. Van **directo
  dentro de `<Document>`**, como hermanas de `PdfPage` -- no se meten
  adentro de un `PdfPage`.
- **Bloques** (`TableOfContents`, `SectionOpener`, `TeamCards`,
  `Timeline`): van adentro de un `PdfPage` (con su pie institucional) y
  siguen en la misma hoja con lo que venga después.

Todas reciben `orientation` (`'landscape'` por defecto -- están
pensadas para el informe apaisado -- o `'portrait'`) y calculan su
ancho útil como las demás. Las cifras no numéricas (`NaN`, infinitos)
se muestran como `0`, los textos largos se cortan con "…" en vez de
desbordar y ninguna usa `\n` suelto en un `<Text>` (pasan por el
`Text` del kit).

**Logo de programa (`logo`).** `CoverPage` y `SectionOpener` aceptan un
`logo` opcional (data URL o ruta de una imagen) para el logo de un
programa puntual -- ej. "Club de Tecnología" en la apertura de esa
sección. El kit no embebe logos de programas (cada app trae el suyo):
los logos de programa vienen a color y no se leen sobre el degradé, así
que se dibujan dentro de una ficha blanca redondeada de tamaño fijo
(30 x 18 mm como máximo; la imagen se ajusta adentro sin deformarse), y
el texto de la banda se angosta para no pisarla.

**Variante liviana para imprimir.** Las hojas de degradé gastan tinta:
`CoverPage`, `SectionOpener`, `BigNumbersPage` y `ClosingPage` aceptan
`variant="light"` -- fondo blanco con la banda de degradé solo arriba
(o, en `SectionOpener`, sin banda: barra fina de degradé, número y
título en navy). Default: `variant="gradient"`.

```tsx
import { Document } from '@react-pdf/renderer'
import {
  PdfPage, SectionTitle, DataTable,
  CoverPage, TableOfContents, BigNumbersPage, SectionOpener, TeamCards, Timeline, ClosingPage,
} from 'dte-pdf-kit'

<Document>
  <CoverPage title="Informe anual del equipo territorial" subtitle="Región 1 · Informe anual 2026 · Equipo territorial"
    period="Enero a diciembre de 2026" issuedAt="Emitido el 11 de diciembre de 2026" />
  <PdfPage orientation="landscape" header="firstPageOnlyCompact" footerText="DTE · Informe anual 2026">
    <TableOfContents items={[{ numero: 1, titulo: 'Clubes de Tecnología', hoja: 4 }]} />
  </PdfPage>
  <BigNumbersPage title="El año en números" figures={[{ value: '248', label: 'Acciones realizadas' }, /* … hasta 6 */]} />
  <PdfPage orientation="landscape" header="firstPageOnlyCompact" footerText="DTE · Informe anual 2026">
    <SectionOpener numero={1} titulo="Clubes de Tecnología" descripcion="Resumen de lo realizado en el año."
      cards={[{ value: 12, label: 'Acciones', detail: '+3 respecto del año anterior' } /* … 3 a 5 */]} />
    <SectionTitle>Detalle</SectionTitle>
    <DataTable /* … */ />
    <SectionTitle>Mes a mes</SectionTitle>
    <Timeline data={[{ label: 'Ene', value: 4 } /* … 12 meses */]} />
  </PdfPage>
  <PdfPage orientation="landscape" header="firstPageOnlyCompact" footerText="DTE · Informe anual 2026">
    <TeamCards members={[{ nombre: 'Ana Pérez', rol: 'Facilitadora territorial', stats: [{ label: 'Acciones', value: 12 }] }]} />
  </PdfPage>
  <ClosingPage title="Gracias" text="Texto breve de cierre." />
</Document>
```

La hoja de cada sección en `TableOfContents` (`hoja`) la calcula quien
arma el informe: `@react-pdf/renderer` solo le da a un `render` el
número de la hoja *actual* (`pageNumber`/`totalPages`), no la de otro
elemento, así que el kit no puede resolver la referencia solo.

### `CoverPage`

Portada: degradé a sangre, título grande (hasta 3 líneas), subtítulo,
período y fecha de emisión, y el logo institucional en blanco (en
`light`, el logo en colores abajo a la derecha). Sin número de hoja ni
pie.

```ts
CoverPage({
  title: string, subtitle?: string, period?: string, issuedAt?: string,
  image?: string,            // data URL o ruta; tarjeta redondeada a la derecha (opcional)
  logo?: string,             // logo de un programa (data URL o ruta); ficha blanca arriba, junto al logo institucional
  variant?: 'gradient' | 'light', orientation?: 'landscape' | 'portrait',
})
```

Sin `image` se ve completa igual (con los círculos translúcidos de
adorno). Con `image`, el texto se angosta al 55% del ancho.

| `variant="gradient"` | `variant="light"` |
|---|---|
| ![CoverPage](docs/screenshots/cover-landscape.png) | ![CoverPage light](docs/screenshots/cover-light-landscape.png) |

### `TableOfContents`

Lista numerada de secciones: número grande en magenta, título y
`hoja N` a la derecha. Con más de 6 secciones en apaisado se parte en
dos columnas (`columns` lo fuerza). Sin ítems no renderiza nada.

```ts
TableOfContents({
  items: { numero: string | number, titulo: string, hoja: string | number }[],
  title?: string,            // default 'Índice'
  columns?: 1 | 2, orientation?: 'landscape' | 'portrait',
})
```

![TableOfContents](docs/screenshots/table-of-contents-landscape.png)

### `SectionOpener`

Banda de degradé con el número (`01`), el título y una línea de
descripción; debajo, de 3 a 5 tarjetas blancas redondeadas montadas
sobre el borde de la banda, cada una con valor grande, rótulo y
`detail`. Más de 6 tarjetas se ignoran; con 0 queda solo la banda. No
parte en dos y no fuerza una hoja nueva: una tabla o un gráfico corto
debajo entra en la misma hoja.

```ts
SectionOpener({
  numero: string | number, titulo: string, descripcion?: string,
  cards: { value: string | number, label: string, detail?: string }[],
  logo?: string,             // logo de un programa (data URL o ruta); ficha blanca a la derecha de la banda
  variant?: 'gradient' | 'light', orientation?: 'landscape' | 'portrait',
})
```

| `variant="gradient"` | `variant="light"` |
|---|---|
| ![SectionOpener](docs/screenshots/section-opener-landscape.png) | ![SectionOpener light](docs/screenshots/section-opener-light-landscape.png) |

(Las dos capturas muestran también la tabla de detalle y el `Timeline`
debajo de la apertura, en la misma hoja.)

### `BigNumbersPage`

Hoja de "El año en números": título y 4 a 6 cifras muy grandes con su
rótulo (la cifra baja de tamaño sola si no entra en su columna).
Apaisado: 4 en una fila o 3 + 3; vertical: 2 por fila.

```ts
BigNumbersPage({
  title: string, subtitle?: string,
  figures: { value: string | number, label: string }[],   // hasta 6
  variant?: 'gradient' | 'light', orientation?: 'landscape' | 'portrait',
})
```

| `variant="gradient"` | `variant="light"` |
|---|---|
| ![BigNumbersPage](docs/screenshots/big-numbers-landscape.png) | ![BigNumbersPage light](docs/screenshots/big-numbers-light-landscape.png) |

### `TeamCards`

Una tarjeta por persona: círculo con iniciales sobre el degradé de
marca, nombre, rol y hasta 4 cifras chicas. Grilla de 4 por fila en
apaisado (3 en vertical; `columns` lo cambia); entran 12 con 4 cifras
en una hoja apaisada y, si hay más, la grilla sigue en la hoja
siguiente (cada tarjeta es indivisible).

```ts
TeamCards({
  members: { nombre: string, rol?: string, iniciales?: string,
             stats?: { label: string, value: string | number }[] }[],
  columns?: 3 | 4, orientation?: 'landscape' | 'portrait',
})
```

![TeamCards](docs/screenshots/team-cards-landscape.png)

### `Timeline`

Tira horizontal "mes a mes": una columna por punto (pensada para 12),
con la cantidad arriba, una barra proporcional sobre una línea de
tiempo con un punto por mes y el rótulo abajo; el mayor valor va en
magenta. Alternativa liviana al `ColumnChart` apilado. Valores
negativos o no numéricos cuentan como 0; sin datos no renderiza nada.

```ts
Timeline({
  data: { label: string, value: number }[],
  showBars?: boolean,        // default true
  orientation?: 'landscape' | 'portrait',
})
```

(Se ve en la captura de `SectionOpener`, debajo de la tabla.)

### `ClosingPage`

Hoja de cierre: título grande ("Gracias" por defecto), texto breve
opcional, hasta 4 líneas de contacto (`lines`) y el logo
institucional. Sin pie.

```ts
ClosingPage({
  title?: string, text?: string, lines?: string[],
  variant?: 'gradient' | 'light', orientation?: 'landscape' | 'portrait',
})
```

| `variant="gradient"` | `variant="light"` |
|---|---|
| ![ClosingPage](docs/screenshots/closing-landscape.png) | ![ClosingPage light](docs/screenshots/closing-light-landscape.png) |

Las capturas salen del informe de ejemplo de los tests
(`tests/fixtures/annual-report.tsx`, 9 hojas) y se regeneran con
`node scripts/build-docs-screenshots.mjs`.

### Tema `tech`, motivo, ícono, logos anchos, anexo e índice con niveles (v0.7.1)

```tsx
// Tema: azul noche + cian + violeta (el rosa solo como acento puntual).
// Disponible en CoverPage, SectionOpener, BigNumbersPage, ClosingPage,
// AppendixOpener y TableOfContents; con variant="light" queda la hoja
// blanca con la banda en tech (mismas hojas que la versión de color).
<CoverPage title="Informe anual 2026" theme="tech" motif="circuit" logo={peat} logoFit="wide" />

<SectionOpener numero={1} titulo="Clubes de Tecnología" cards={cards} theme="tech" icon="chart" logo={peat} logoFit="wide" />

<AppendixOpener letra="A" titulo="Detalle de acciones por distrito" descripcion="Tablas completas" />

<TableOfContents items={[
  { numero: 1, titulo: 'Clubes', hoja: 4 },
  { nivel: 2, numero: '1.1', titulo: 'Detalle', hoja: 5 },
  { nivel: 3, titulo: 'Tercer nivel', hoja: 6 },
  { numero: 'A', titulo: 'Anexo', hoja: 20 },
]} />

<PdfPage header="firstPageOnlyCompact" runningHead="Clubes de Tecnología">…</PdfPage>
```

- **`theme?: 'brand' | 'tech'`** (default `brand`: nada cambia). Tokens nuevos en `colors`: `techNightDeep`, `techNight`, `techViolet`, `techVioletDeep`, `techCyan`, `techCyanSoft`, y para fondo blanco `techCyanText`/`techVioletText`; degradé `gradientTech`. `themeTokens(theme)` devuelve los colores y el motivo por defecto de cada tema. Cada par de texto/fondo tiene contraste >= 4,5:1. Las piezas que no llevan `theme` (`KpiCard`, `TeamCards`, `Timeline`, `ChartCard`…) conservan los colores de marca.
- **`motif?: 'circles' | 'dots' | 'circuit' | 'none'`** en `CoverPage`, `BigNumbersPage`, `ClosingPage` y `SectionOpener`: por defecto `circles` en `brand` (como siempre) y `dots` en `tech`; en la banda de `SectionOpener`, ninguno en `brand`. Son vectores livianos (una `Path` los puntos, otra las líneas), determinísticos y muy sutiles.
- **`icon?: IconName`** en `SectionOpener`: el ícono (chart, calendar, place, people, gear) en un círculo a la derecha de la banda, junto al `logo`.
- **`logoFit?: 'square' | 'wide'`** + slot **`logo`** en `CoverPage`, `SectionOpener`, `BigNumbersPage` (arriba a la derecha), `ClosingPage` (abajo a la derecha) y `AppendixOpener`: `wide` es una ficha de 70 x 14 mm para logos tipo banner (1920 x 176); en hojas angostas se acota y se achica en proporción (`logoChipSize`). El título cede el lugar a la ficha.
- **`AppendixOpener`**: apertura sobria de anexo, sin banda ni tarjetas (línea de degradé, "Anexo" + letra grande, título, descripción). No se parte y no queda solo al pie.
- **`TableOfContents`**: cada ítem acepta `nivel` (1, 2 o 3) y `numero` opcional en los niveles 2 y 3; un anexo es un ítem de nivel 1 con `numero: 'A'`.
- **`PdfPage runningHead`**: línea de 7pt en el margen superior de las hojas 2 en adelante (la hoja 1 no la lleva, ni siquiera tapada), sin barra. Solo con `header` `firstPageOnly`, `firstPageOnlyCompact` o `never`; con barra fina se ignora.

## Cómo agregar un reporte nuevo

1. Armar el componente del reporte con un único `<PdfPage>` (o varios,
   uno por cada bloque de páginas) como raíz, usando `ReportTitle`,
   `SectionTitle`, `KpiCard`/`KpiGrid`, `StatusChips`, `DataTable` y
   las celdas de `cells.tsx` para todo el contenido. No definir estilos
   propios de color, fuente, margen o header/footer -- si falta algo,
   es una señal de que el kit necesita un componente o una variante
   nueva, no un estilo suelto en el reporte.
2. Si una tabla necesita un tipo de celda que no existe todavía,
   agregarlo a `cells.tsx` (en este repo, no copiado en la app) y
   publicar una versión nueva del paquete.
3. Renderizar con `renderToBuffer`/`renderToStream` de
   `@react-pdf/renderer`, como cualquier documento de la librería --
   el kit no envuelve esa parte.
4. Antes de dar por terminado el reporte: generarlo, convertirlo a
   imagen (ej. `pdftoppm -png -r 150`) y revisar que no haya texto
   cortado ni tablas rotas entre páginas; confirmar con `pdffonts` que
   Encode Sans quedó embebida (`emb yes`).

## Tests

```bash
npm test
```

Corre con el test runner nativo de Node (`node --test`), sin sumar un
framework de testing nuevo. Compila primero (`pretest`) y bundlea con
`esbuild` los fixtures `.tsx` de `tests/fixtures/` a `.mjs` (hace falta
porque `node --test` no trae loader de TSX, y `tsx` no puede cargar
`@react-pdf/renderer`). Los tests que dependen de `pdftotext`/
`pdffonts`/`pdfinfo` (poppler-utils) se saltan solos si el binario no
está instalado, en vez de fallar.

## Cómo funciona el build

El paquete se instala vía `github:silvioridolfi/dte-pdf-kit`, así que
tiene que funcionar sin que quien lo instala corra un build a mano.
Se eligió **compilar en el `prepare` script de npm** (en vez de
commitear `dist/` al repo) porque:

> `prepare` corre automáticamente en cada `npm install` de una
> dependencia de git -- es la forma nativa de npm de pedir un build
> post-instalación, evita el riesgo de que `dist/` quede
> desincronizado de `src/` en un commit, y ya se verificó que funciona
> (`npm install` sobre un clone limpio del repo corre `build:assets` +
> `tsc` solo y deja `dist/` listo).

Las fuentes (Encode Sans, 6 pesos TTF) y el logo institucional viajan
embebidos como `data:` URLs en `src/generated-assets.ts` (generado por
`npm run build:assets` a partir de los binarios en `assets/`) en vez
de como rutas de archivo: una ruta de archivo depende de que el
bundler de quien consume el paquete (ej. Next.js en Vercel) detecte y
empaquete ese archivo en la función serverless, y con un paquete
externo cargado por ruta dinámica ese tracing puede fallar en
silencio. Una `data:` URL viaja embebida en el JS compilado, sin
ninguna dependencia de archivos en runtime -- ya probado con
`@react-pdf/font` (fuentes) y `@react-pdf/image` (logo).

Para cambiar una fuente o el logo: reemplazar el binario en `assets/`
y correr `npm run build:assets` (o `npm run build`) de nuevo -- nunca
editar `src/generated-assets.ts` a mano.
