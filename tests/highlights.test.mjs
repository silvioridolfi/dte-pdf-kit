// Pedido v0.7.0, puntos 2 y 3: HighlightList, Insight, íconos y las
// tarjetas heredando la orientación de la PdfPage (antes, dos
// ChartCard size="half" en una hoja apaisada dejaban vacío el costado
// derecho porque `orientation` valía 'portrait' por defecto).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { ICON_NAMES, Icon, IconBadge, HighlightList, Insight, Sparkline } from '../dist/index.js'

function hasTools() {
  try {
    for (const t of ['pdftotext', 'pdftoppm', 'pdffonts']) execFileSync(t, ['-v'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}
const skip = () => !hasTools() && 'poppler-utils no está instalado'

function render(caso, orientation = 'landscape') {
  const dir = mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-test-'))
  const pdf = path.join(dir, 'out.pdf')
  execFileSync('node', [path.join(import.meta.dirname, 'fixtures', 'highlights.mjs'), pdf, caso, orientation], { stdio: 'inherit' })
  return pdf
}
const text = (pdf) => execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' })
function words(pdf) {
  const xml = execFileSync('pdftotext', ['-bbox', pdf, '-'], { encoding: 'utf8' })
  return [...xml.matchAll(/<word xMin="(-?[\d.]+)" yMin="(-?[\d.]+)" xMax="(-?[\d.]+)" yMax="(-?[\d.]+)">([^<]*)<\/word>/g)].map((m) => ({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], t: m[5] }))
}
function raster(pdf, dpi = 100) {
  const prefix = path.join(mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-px-')), 'p')
  execFileSync('pdftoppm', ['-r', String(dpi), '-f', '1', '-l', '1', '-singlefile', pdf, prefix])
  const buf = readFileSync(`${prefix}.ppm`)
  const m = buf.toString('latin1', 0, 30).match(/^P6\s+(\d+)\s+(\d+)\s+255\s/)
  return { w: +m[1], h: +m[2], data: buf.subarray(m[0].length) }
}

test('se exportan HighlightList, Insight, Icon, IconBadge, ICON_NAMES y Sparkline', () => {
  for (const f of [HighlightList, Insight, Icon, IconBadge, Sparkline]) assert.equal(typeof f, 'function')
  assert.deepEqual([...ICON_NAMES].sort(), ['calendar', 'chart', 'gear', 'people', 'place'])
})

test('HighlightList + Insight + ChartCard insight: todo el texto sale completo, formateado y dentro de los márgenes', { skip: skip() }, () => {
  const pdf = render('highlights')
  const flat = text(pdf).replace(/\s+/g, ' ')
  assert.ok(!flat.includes('…'), 'no debería haber "…"')
  for (const piece of ['1.861', '248', '96', '18.450', 'establecimientos acompañados', 'puntos suspensivos', 'ícono de engranaje', 'El 62 % de las acciones', 'Ensenada y Berisso suman']) {
    assert.ok(flat.includes(piece), `falta "${piece}"`)
  }
  for (const w of words(pdf)) assert.ok(w.x0 >= 42 && w.x1 <= 842 - 42 + 0.5, `"${w.t}" fuera de los márgenes (${w.x0.toFixed(1)}..${w.x1.toFixed(1)})`)
  const fonts = execFileSync('pdffonts', [pdf], { encoding: 'utf8' }).split('\n').slice(2).map((l) => l.trim()).filter(Boolean)
  for (const l of fonts) assert.match(l, /^[A-Z]+\+EncodeSans-/, `fuente inesperada: ${l}`)
})

test('los 5 íconos se dibujan, cada uno distinto de los demás', { skip: skip() }, () => {
  const pdf = render('icons')
  const img = raster(pdf)
  // Cada ícono ocupa 40pt, con 60pt de separación: recorto 5 celdas de 100pt desde el margen.
  const dark = (x0, x1) => {
    const pts = []
    for (let y = 0; y < img.h; y++)
      for (let x = x0; x < x1; x++) {
        const i = (y * img.w + x) * 3
        if (img.data[i] < 120) pts.push(`${x - x0},${y}`)
      }
    return pts
  }
  const px = (pt) => Math.round((pt * 100) / 72)
  const left = px(42.5)
  const cells = []
  for (let k = 0; k < 5; k++) cells.push(dark(left + px(k * 100), left + px(k * 100 + 45)))
  cells.forEach((c, k) => assert.ok(c.length > 60, `el ícono ${ICON_NAMES[k]} casi no dibuja nada (${c.length}px)`))
  const sizes = new Set(cells.map((c) => c.length))
  assert.equal(sizes.size, 5, `los 5 íconos deberían ser distintos: ${[...sizes]}`)
})

test('ChartCard y KpiCard heredan la orientación de la PdfPage: dos half ocupan el ancho completo en apaisado', { skip: skip() }, () => {
  const pdf = render('half', 'landscape')
  const ws = words(pdf)
  const x0 = (t) => ws.find((w) => w.t === t).x0
  const cw = 842 - 2 * 42.5
  const half = (cw - 8) / 2
  assert.ok(Math.abs(x0('TITULO_IZQ') - (42.5 + 8)) < 3, `izquierda en ${x0('TITULO_IZQ')}`)
  assert.ok(Math.abs(x0('TITULO_DER') - (42.5 + half + 8 + 8)) < 3, `derecha en ${x0('TITULO_DER')}: el costado derecho quedó vacío`)
  // el "full" ocupa toda la fila y las 3 KPI de 31 % llenan el ancho útil
  assert.ok(Math.abs(x0('TITULO_COMPLETO') - (42.5 + 8)) < 3)
  assert.ok(x0('KPI_TRES') > 42.5 + cw * 0.6, `la 3ª KPI arranca en ${x0('KPI_TRES')}`)
})

test('en una PdfPage vertical sigue igual que antes (portrait por defecto)', { skip: skip() }, () => {
  const pdf = render('half', 'portrait')
  const ws = words(pdf)
  const cw = 595.28 - 2 * 42.5
  const half = (cw - 8) / 2
  assert.ok(Math.abs(ws.find((w) => w.t === 'TITULO_DER').x0 - (42.5 + half + 8 + 8)) < 3)
})
