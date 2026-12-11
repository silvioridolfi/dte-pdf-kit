// Pedido v0.7.0, puntos 5 a 7 (v0.7.1): tema tech, motivo vectorial,
// ícono en SectionOpener, encabezado corrido, ficha de logo ancha,
// AppendixOpener y subniveles del índice.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { colors, contrastRatio, dotGridPath, circuitPaths, logoChipSize, themeTokens, mm, AppendixOpener, Motif } from '../dist/index.js'

function hasTools() {
  try {
    for (const t of ['pdftotext', 'pdftoppm', 'pdffonts', 'pdfinfo']) execFileSync(t, ['-v'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}
const skip = () => !hasTools() && 'poppler-utils no está instalado'
const dir = mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-test-'))
let n = 0
function render(caso, variant = 'gradient', extra) {
  const pdf = path.join(dir, `v${n++}.pdf`)
  execFileSync('node', [path.join(import.meta.dirname, 'fixtures', 'v071.mjs'), pdf, caso, variant, ...(extra ? [extra] : [])], { stdio: 'inherit' })
  return pdf
}
const pagesOf = (pdf) => Number(execFileSync('pdfinfo', [pdf], { encoding: 'utf8' }).match(/Pages:\s+(\d+)/)[1])
const pageText = (pdf, p) => execFileSync('pdftotext', ['-layout', '-f', String(p), '-l', String(p), pdf, '-'], { encoding: 'utf8' })
function words(pdf, p = 1) {
  const xml = execFileSync('pdftotext', ['-bbox', '-f', String(p), '-l', String(p), pdf, '-'], { encoding: 'utf8' })
  return [...xml.matchAll(/<word xMin="(-?[\d.]+)" yMin="(-?[\d.]+)" xMax="(-?[\d.]+)" yMax="(-?[\d.]+)">([^<]*)<\/word>/g)].map((m) => ({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], t: m[5] }))
}
function pixel(pdf, p, xPt, yPt) {
  const prefix = path.join(mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-px-')), 'p')
  execFileSync('pdftoppm', ['-r', '72', '-f', String(p), '-l', String(p), '-singlefile', pdf, prefix])
  const buf = readFileSync(`${prefix}.ppm`)
  const m = buf.toString('latin1', 0, 30).match(/^P6\s+(\d+)\s+(\d+)\s+255\s/)
  const i = m[0].length + (Math.round(yPt) * +m[1] + Math.round(xPt)) * 3
  return [buf[i], buf[i + 1], buf[i + 2]]
}

test('tokens tech: cada par de colores del tema tiene contraste >= 4,5:1', () => {
  const pairs = [
    [colors.techCyan, colors.techNight], [colors.techCyan, colors.techNightDeep], [colors.techCyanSoft, colors.techVioletDeep],
    [colors.techCyanSoft, colors.techNight], [colors.white, colors.techVioletDeep], [colors.white, colors.techNight],
    [colors.techCyanText, colors.white], [colors.techVioletText, colors.white],
  ]
  for (const [a, b] of pairs) assert.ok(contrastRatio(a, b) >= 4.5, `${a} sobre ${b}: ${contrastRatio(a, b).toFixed(2)}`)
})

test('themeTokens: brand mantiene lo de siempre y tech cambia acentos y motivo', () => {
  assert.equal(themeTokens().accentOnDark, colors.skyLight)
  assert.equal(themeTokens('brand').defaultMotif, 'circles')
  assert.equal(themeTokens('tech').defaultMotif, 'dots')
  assert.equal(themeTokens('tech').accentOnDark, colors.techCyan)
})

test('logoChipSize: square 30x18 mm, wide 70x14 mm, y se acota en hojas angostas', () => {
  assert.deepEqual(logoChipSize('square'), { width: mm(30), maxHeight: mm(18) })
  assert.deepEqual(logoChipSize('wide'), { width: mm(70), maxHeight: mm(14) })
  const narrow = logoChipSize('wide', mm(35))
  assert.equal(narrow.width, mm(35))
  assert.ok(Math.abs(narrow.maxHeight - mm(7)) < 1e-6)
})

test('motivo: la grilla de puntos y el circuito son determinísticos y quedan dentro de su caja', () => {
  const a = dotGridPath(100, 10, 200, 80)
  assert.equal(a, dotGridPath(100, 10, 200, 80))
  const nums = [...a.matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]])
  assert.ok(nums.length > 20)
  for (const [x, y] of nums) assert.ok(x >= 100 && x <= 300 && y >= 10 && y <= 90)
  const c = circuitPaths(100, 10, 200, 80)
  assert.deepEqual(c, circuitPaths(100, 10, 200, 80))
  for (const nd of c.nodes) assert.ok(nd.cx >= 100 && nd.cx <= 300 && nd.cy >= 10 && nd.cy <= 90)
  assert.ok(a.length < 40000, 'el motivo es liviano')
  assert.equal(typeof Motif, 'function')
  assert.equal(typeof AppendixOpener, 'function')
})

test('tema tech: gradient y light dan las mismas hojas, sin "…", solo Encode Sans, y fondo noche', { skip: skip() }, () => {
  const color = render('paginas', 'gradient')
  const light = render('paginas', 'light')
  assert.equal(pagesOf(color), 5)
  assert.equal(pagesOf(light), 5, 'light mantiene las mismas hojas')
  for (const pdf of [color, light]) {
    const all = [1, 2, 3, 4, 5].map((p) => pageText(pdf, p)).join(' ').replace(/\s+/g, ' ')
    assert.ok(!all.includes('…'))
    for (const piece of ['Informe anual 2026', 'El año en números', '1.861', 'Clubes de Tecnología', 'Detalle de acciones por distrito', 'Gracias']) assert.ok(all.includes(piece), `falta "${piece}"`)
    const fonts = execFileSync('pdffonts', [pdf], { encoding: 'utf8' }).split('\n').slice(2).map((l) => l.trim()).filter(Boolean)
    for (const l of fonts) assert.match(l, /^[A-Z]+\+EncodeSans-/)
  }
  // portada tech a sangre: la esquina superior izquierda es azul noche (no el navy de marca)
  const [r, g, b] = pixel(color, 1, 3, 3)
  assert.ok(r < 25 && g < 50 && b > 25 && b < 90, `esquina ${r},${g},${b}`)
  // y en el medio-derecha de la portada hay violeta/azul, no magenta (r muy alto)
  const [r2] = pixel(color, 1, 835, 585)
  assert.ok(r2 < 110, `la esquina inferior derecha no debería ser rosa: r=${r2}`)
})

test('logo ancho: el título de SectionOpener/BigNumbersPage no invade la ficha', { skip: skip() }, () => {
  const pdf = render('paginas', 'gradient')
  const chipLeft = 842 - mm(18) - mm(70) // BigNumbersPage: ficha absoluta arriba a la derecha
  for (const w of words(pdf, 2).filter((x) => x.y1 < 100)) assert.ok(w.x1 <= chipLeft + 1, `"${w.t}" invade la ficha (${w.x1.toFixed(0)} > ${chipLeft.toFixed(0)})`)
  const opener = words(pdf, 3)
  const cw = 842 - 2 * mm(15)
  const titulo = opener.find((w) => w.t === 'Clubes')
  assert.ok(titulo && titulo.x1 < mm(15) + cw * 0.7)
})

test('SectionOpener icon: con ícono cambia el dibujo de la banda y el texto queda igual', { skip: skip() }, () => {
  const con = render('opener', 'gradient')
  const sin = render('opener', 'gradient', 'sin')
  assert.equal(pageText(con, 1).replace(/\s+/g, ' '), pageText(sin, 1).replace(/\s+/g, ' '))
  const prefix = (pdf, k) => {
    const p = path.join(dir, `ic${k}`)
    execFileSync('pdftoppm', ['-r', '72', '-f', '1', '-l', '1', '-singlefile', pdf, p])
    return readFileSync(`${p}.ppm`)
  }
  assert.notDeepEqual(prefix(con, 'a'), prefix(sin, 'b'))
})

test('runningHead: solo en las hojas 2 en adelante, ni una línea en la hoja 1', { skip: skip() }, () => {
  const pdf = render('corrido')
  assert.ok(pagesOf(pdf) >= 3)
  assert.ok(!pageText(pdf, 1).includes('CABEZAL_CORRIDO'))
  for (let p = 2; p <= pagesOf(pdf); p++) {
    assert.ok(pageText(pdf, p).includes('CABEZAL_CORRIDO'), `falta en la hoja ${p}`)
    const w = words(pdf, p).find((x) => x.t === 'CABEZAL_CORRIDO')
    assert.ok(w.y0 < mm(10), 'va en el margen superior')
  }
})

test('TableOfContents: niveles 2 y 3 sangrados, y un anexo con letra', { skip: skip() }, () => {
  const pdf = render('indice')
  const ws = words(pdf, 1)
  const x = (t) => ws.find((w) => w.t === t).x0
  assert.ok(x('NIVEL_DOS') > x('NIVEL_UNO') + 20, 'el nivel 2 va sangrado')
  assert.ok(x('NIVEL_TRES') > x('NIVEL_DOS') + 10, 'el nivel 3 va más sangrado que el 2')
  assert.ok(ws.some((w) => w.t === 'A') && ws.some((w) => w.t === 'A.1'))
  const text = pageText(pdf, 1).replace(/\s+/g, ' ')
  assert.ok(text.includes('hoja 20') || /hoja\s*20/.test(text))
})

test('AppendixOpener: muestra etiqueta, letra, título y descripción', { skip: skip() }, () => {
  const pdf = render('paginas')
  const t = pageText(pdf, 4).replace(/\s+/g, ' ')
  for (const piece of ['Anexo', 'A', 'Detalle de acciones por distrito', 'Tablas completas del período']) assert.ok(t.includes(piece), piece)
})
