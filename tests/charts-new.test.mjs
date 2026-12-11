// Pedido v0.7.0, punto 3: DonutChart, RankedBars, HeatGrid, ProgressRing.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { DonutChart, RankedBars, HeatGrid, ProgressRing, ringSectorPath, heatColor, readableOn, contrastRatio, colors } from '../dist/index.js'

function hasTools() {
  try {
    for (const t of ['pdftotext', 'pdffonts']) execFileSync(t, ['-v'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}
const skip = () => !hasTools() && 'poppler-utils no está instalado'
function render(caso, orientation = 'landscape') {
  const pdf = path.join(mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-test-')), 'out.pdf')
  execFileSync('node', [path.join(import.meta.dirname, 'fixtures', 'charts-new.mjs'), pdf, caso, orientation], { stdio: 'inherit' })
  return pdf
}
const flat = (pdf) => execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' }).replace(/\s+/g, ' ')
function words(pdf) {
  const xml = execFileSync('pdftotext', ['-bbox', pdf, '-'], { encoding: 'utf8' })
  return [...xml.matchAll(/<word xMin="(-?[\d.]+)" yMin="(-?[\d.]+)" xMax="(-?[\d.]+)" yMax="(-?[\d.]+)">([^<]*)<\/word>/g)].map((m) => ({ x0: +m[1], x1: +m[3], t: m[5] }))
}

test('se exportan los cuatro gráficos y los helpers', () => {
  for (const f of [DonutChart, RankedBars, HeatGrid, ProgressRing, ringSectorPath, heatColor, readableOn]) assert.equal(typeof f, 'function')
})

test('ringSectorPath: una vuelta completa no colapsa y un cuarto tiene arco chico', () => {
  assert.ok(ringSectorPath(50, 50, 50, 30, 0, 1).split('A').length > 3, 'la vuelta completa va en dos mitades')
  assert.match(ringSectorPath(50, 50, 50, 30, 0, 0.25), /A 50 50 0 0 1/)
  assert.match(ringSectorPath(50, 50, 50, 30, 0, 0.75), /A 50 50 0 1 1/)
})

test('readableOn elige siempre un texto con contraste >= 4,5:1 en toda la escala del HeatGrid', () => {
  for (let k = 0; k <= 10; k++) {
    const bg = heatColor(colors.navy, k / 10)
    assert.ok(contrastRatio(bg, readableOn(bg)) >= 4.5, `intensidad ${k / 10}: ${bg}`)
  }
})

test('los cuatro gráficos: textos completos, sin "…", números es-AR, dentro de los márgenes y solo Encode Sans', { skip: skip() }, () => {
  const pdf = render('todo')
  const text = flat(pdf)
  assert.ok(!text.includes('…'))
  for (const piece of ['2.550', '1.240', '49 %', 'larguísimo que no debe cortarse con puntos suspensivos jamás', '1.500', '1.861', 'La Plata lidera', '72 %', '100 %', '0 %', 'Metas cumplidas', 'anillo']) {
    assert.ok(text.includes(piece), `falta "${piece}"`)
  }
  for (const w of words(pdf)) assert.ok(w.x0 >= 42 && w.x1 <= 842 - 42 + 0.5, `"${w.t}" fuera de márgenes`)
  const fonts = execFileSync('pdffonts', [pdf], { encoding: 'utf8' }).split('\n').slice(2).map((l) => l.trim()).filter(Boolean)
  for (const l of fonts) assert.match(l, /^[A-Z]+\+EncodeSans-/)
})

test('RankedBars ordena de mayor a menor y numera', { skip: skip() }, () => {
  const text = flat(render('todo'))
  const i = (s) => text.indexOf(s)
  assert.ok(i('La Plata') < i('Distrito con un nombre larguísimo que no debe cortarse') && text.indexOf('Ensenada') < text.indexOf('Berisso'))
})

test('sin datos: cada gráfico muestra su texto y un solo valor no rompe la dona', { skip: skip() }, () => {
  const text = flat(render('vacios', 'portrait'))
  for (const t of ['DONUT_VACIO', 'RANK_VACIO', 'HEAT_VACIO', 'Único']) assert.ok(text.includes(t), t)
  assert.match(text, /5\s*100 %/)
})
