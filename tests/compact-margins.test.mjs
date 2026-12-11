// Pedido v0.5.6: header="firstPageOnlyCompact" -- igual que
// "firstPageOnly" (sin barra en ninguna hoja, hoja 1 con 17mm para el
// aire del banner de ReportHero) pero con margen superior de 10mm en
// las hojas 2+ y margen inferior de 24mm en TODAS las hojas. Todo
// medido con `pdftotext -bbox`/`pdffonts`/`pdfinfo` sobre PDF
// generados con el kit. "firstPageOnly" no debe cambiar.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pageMargins, footer } from '../dist/index.js'

const MM = 72 / 25.4
const HEADER_TEXT = 'Dirección de Tecnología Educativa'

function hasPoppler() {
  try {
    execFileSync('pdftotext', ['-v'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}
const skip = () => !hasPoppler() && 'poppler-utils no está instalado'

function render(args) {
  const dir = mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-test-'))
  const pdfPath = path.join(dir, 'compact.pdf')
  execFileSync('node', [path.join(import.meta.dirname, 'fixtures', 'compact-margins.mjs'), pdfPath, ...args], {
    stdio: 'inherit',
  })
  return pdfPath
}

function pageCount(pdfPath) {
  return Number(execFileSync('pdfinfo', [pdfPath], { encoding: 'utf8' }).match(/^Pages:\s+(\d+)/m)[1])
}

function pageHeight(pdfPath) {
  return Number(execFileSync('pdfinfo', [pdfPath], { encoding: 'utf8' }).match(/Page size:\s+[\d.]+ x ([\d.]+)/)[1])
}

function bbox(pdfPath, page) {
  const xml = execFileSync('pdftotext', ['-bbox', '-f', String(page), '-l', String(page), pdfPath, '-'], {
    encoding: 'utf8',
  })
  return [...xml.matchAll(/<word xMin="(-?[\d.]+)" yMin="(-?[\d.]+)" xMax="(-?[\d.]+)" yMax="(-?[\d.]+)">([^<]*)<\/word>/g)].map(
    (m) => ({ yMin: Number(m[2]), yMax: Number(m[4]), text: m[5] }),
  )
}

function yOf(words, text) {
  const w = words.find((w) => w.text === text)
  if (!w) throw new Error(`no se encontró "${text}" -- palabras: ${JSON.stringify(words.map((w) => w.text))}`)
  return w.yMin
}

// Última fila "Fila N" de la hoja: el "Fila" más bajo (los números
// sueltos "N" no se usan porque el pie trae "2 / 5").
function lastRowBottom(words) {
  const filas = words.filter((w) => w.text === 'Fila')
  return Math.max(...filas.map((w) => w.yMax))
}

test('los tokens nuevos existen y valen 10mm y 24mm', () => {
  assert.ok(Math.abs(pageMargins.continuationTopCompact - 10 * MM) < 0.01)
  assert.ok(Math.abs(pageMargins.bottomCompact - 24 * MM) < 0.01)
})

for (const orientation of ['portrait', 'landscape']) {
  test(`firstPageOnlyCompact, ${orientation}: hoja 1 igual que firstPageOnly (eyebrow sin cambios)`, { skip: skip() }, () => {
    const compact = render([orientation, 'firstPageOnlyCompact'])
    const base = render([orientation, 'firstPageOnly'])
    const yc = yOf(bbox(compact, 1), 'REGIÓN')
    const yb = yOf(bbox(base, 1), 'REGIÓN')
    assert.ok(Math.abs(yc - yb) <= 0.5, `eyebrow compact y=${yc}, firstPageOnly y=${yb}`)
  })

  test(`firstPageOnlyCompact, ${orientation}: el primer texto de las hojas 2+ queda a <= 12mm, sin barra`, { skip: skip() }, () => {
    const pdf = render([orientation, 'firstPageOnlyCompact'])
    assert.ok(pageCount(pdf) >= 3, `se esperaban >= 3 hojas, dio ${pageCount(pdf)}`)
    const y2 = yOf(bbox(pdf, 2), 'MARCADOR_HOJA_2')
    assert.ok(Math.abs(y2 - pageMargins.continuationTopCompact) <= 0.5, `hoja 2: y=${y2}, se esperaba ~${(10 * MM).toFixed(2)} (10mm)`)
    for (let p = 2; p <= pageCount(pdf); p++) {
      const first = Math.min(...bbox(pdf, p).map((w) => w.yMin))
      assert.ok(first <= 12 * MM, `hoja ${p}: primer texto en y=${first}, > 12mm`)
    }
    const text = execFileSync('pdftotext', [pdf, '-'], { encoding: 'utf8' })
    assert.equal(text.split(HEADER_TEXT).length - 1, 0, 'no debería haber texto de la barra')
    assert.equal(text.split('DTE').length - 1, 0, '"DTE" (de la barra) no debería aparecer')
  })

  for (const withFooterText of [false, true]) {
    test(
      `firstPageOnlyCompact, ${orientation}${withFooterText ? ' + footerText' : ''}: la última fila queda >= 3mm sobre el logo del pie y ocupa más que firstPageOnly`,
      { skip: skip() },
      () => {
        const args = withFooterText ? ['120', '1'] : ['120']
        const pdf = render([orientation, 'firstPageOnlyCompact', ...args])
        const H = pageHeight(pdf)
        const logoTop = H - footer.logoBottom - footer.logoHeight
        for (let p = 1; p <= pageCount(pdf); p++) {
          const bottom = lastRowBottom(bbox(pdf, p))
          if (!Number.isFinite(bottom)) continue
          assert.ok(bottom <= logoTop - 3 * MM + 0.5, `hoja ${p}: última fila termina en y=${bottom}, el logo arranca en ${logoTop} (hace falta >= 3mm)`)
        }
        // y efectivamente usa el margen inferior chico: en una hoja
        // intermedia llena, la última fila llega más abajo que con 28mm.
        const base = render([orientation, 'firstPageOnly', ...args])
        const compactMid = lastRowBottom(bbox(pdf, 2))
        const baseMid = lastRowBottom(bbox(base, 2))
        assert.ok(compactMid > baseMid + 2 * MM, `hoja 2: compact llega a y=${compactMid}, firstPageOnly a y=${baseMid} -- debería llegar >= 2mm más abajo`)
      },
    )
  }

  test(`firstPageOnlyCompact, ${orientation}: no da más hojas que firstPageOnly y solo usa Encode Sans`, { skip: skip() }, () => {
    const compact = render([orientation, 'firstPageOnlyCompact'])
    const base = render([orientation, 'firstPageOnly'])
    assert.ok(pageCount(compact) <= pageCount(base), `compact ${pageCount(compact)} hojas, firstPageOnly ${pageCount(base)}`)
    const fonts = execFileSync('pdffonts', [compact], { encoding: 'utf8' }).split('\n').slice(2).map((l) => l.trim()).filter(Boolean)
    assert.ok(fonts.length > 0)
    for (const l of fonts) assert.match(l, /^[A-Z]+\+EncodeSans-/, `fuente inesperada: ${l}`)
  })

  test(`firstPageOnly (sin cambios), ${orientation}: hoja 2 sigue a 17mm`, { skip: skip() }, () => {
    const pdf = render([orientation, 'firstPageOnly'])
    const y2 = yOf(bbox(pdf, 2), 'MARCADOR_HOJA_2')
    assert.ok(Math.abs(y2 - pageMargins.firstPageTopNoHeader) <= 0.5, `y=${y2}`)
  })
}
