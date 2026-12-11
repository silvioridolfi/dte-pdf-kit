// Pedido de la agenda: header="firstPageOnly" -- sin la barra fina en
// NINGUNA hoja (ni la 1 ni las siguientes) y con el margen superior
// chico (17mm, el mismo que "afterFirstPage" usa en la hoja 1) en
// TODAS las hojas, sin el ContinuationTopSpacer que "afterFirstPage"
// usa para reponer el margen grande en las hojas 2+ (acá no hace
// falta reponer nada, nunca hubo barra que compensar). Reusa el mismo
// fixture de tests/first-page-margin.test.mjs (ya acepta cualquier
// `headerMode` por argv). Todo medido con `pdftotext`/`pdftotext
// -bbox`/`pdffonts` sobre PDF generados con el kit.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pageMargins } from '../dist/index.js'

const HEADER_TEXT = 'Dirección de Tecnología Educativa'

function hasPoppler() {
  try {
    execFileSync('pdftotext', ['-v'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

function renderFixture(outPath, args) {
  execFileSync('node', [path.join(import.meta.dirname, 'fixtures', 'first-page-margin.mjs'), outPath, ...args], {
    stdio: 'inherit',
  })
}

function bbox(pdfPath, page) {
  const xml = execFileSync('pdftotext', ['-bbox', '-f', String(page), '-l', String(page), pdfPath, '-'], {
    encoding: 'utf8',
  })
  const words = []
  for (const m of xml.matchAll(/<word xMin="(-?[\d.]+)" yMin="(-?[\d.]+)" xMax="(-?[\d.]+)" yMax="(-?[\d.]+)">([^<]*)<\/word>/g)) {
    words.push({ xMin: Number(m[1]), yMin: Number(m[2]), xMax: Number(m[3]), yMax: Number(m[4]), text: m[5] })
  }
  return words
}

function yOf(words, text) {
  const w = words.find((w) => w.text === text)
  if (!w) throw new Error(`no se encontró "${text}" en la hoja -- palabras: ${JSON.stringify(words.map((w) => w.text))}`)
  return w.yMin
}

function countOccurrences(text, needle) {
  return text.split(needle).length - 1
}

function pageCount(pdfPath) {
  const out = execFileSync('pdfinfo', [pdfPath], { encoding: 'utf8' })
  return Number(out.match(/^Pages:\s+(\d+)/m)[1])
}

// Mismo valor de referencia que first-page-margin.test.mjs (ver ahí):
// medido con este fixture con header="always", antes de la reducción
// de margen.
const BASELINE_EYEBROW_Y = 96.535828
const EXPECTED_REDUCTION_PT = pageMargins.top - pageMargins.firstPageTopNoHeader

for (const orientation of ['portrait', 'landscape']) {
  test(
    `header="firstPageOnly", ${orientation}: el eyebrow de la hoja 1 sube ~12mm (igual que afterFirstPage)`,
    { skip: !hasPoppler() && 'poppler-utils no está instalado' },
    () => {
      const dir = mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-test-'))
      const pdfPath = path.join(dir, 'first-page-only.pdf')
      renderFixture(pdfPath, [orientation, 'firstPageOnly', '2'])

      const y = yOf(bbox(pdfPath, 1), 'REGIÓN')
      const expected = BASELINE_EYEBROW_Y - EXPECTED_REDUCTION_PT
      assert.ok(Math.abs(y - expected) <= 1, `eyebrow en y=${y}, se esperaba ~${expected.toFixed(2)} (±1pt)`)
    },
  )
}

for (const orientation of ['portrait', 'landscape']) {
  test(
    `header="firstPageOnly", ${orientation}: la hoja 2 no tiene ninguna palabra de la barra y el contenido arranca a 17mm`,
    { skip: !hasPoppler() && 'poppler-utils no está instalado' },
    () => {
      const dir = mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-test-'))
      const pdfPath = path.join(dir, 'first-page-only.pdf')
      renderFixture(pdfPath, [orientation, 'firstPageOnly', '2'])

      const page2Text = execFileSync('pdftotext', ['-f', '2', '-l', '2', pdfPath, '-'], { encoding: 'utf8' })
      assert.equal(countOccurrences(page2Text, 'DTE'), 0, '"DTE" (de la barra) no debería aparecer en la hoja 2')
      assert.equal(countOccurrences(page2Text, HEADER_TEXT), 0, `"${HEADER_TEXT}" no debería aparecer en la hoja 2`)
      assert.equal(countOccurrences(page2Text, 'Resumen'), 0, 'el título del headerTitle no corresponde acá')

      const y = yOf(bbox(pdfPath, 2), 'MARCADOR_HOJA_2')
      assert.ok(
        Math.abs(y - pageMargins.firstPageTopNoHeader) <= 0.5,
        `contenido de la hoja 2 en y=${y}, se esperaba ${pageMargins.firstPageTopNoHeader.toFixed(2)} (17mm, ±0,5pt) -- sin el spacer que repone el margen grande`,
      )
    },
  )
}

test(
  'header="firstPageOnly": no deja ninguna palabra de la barra en ninguna hoja, en un informe de varias hojas',
  { skip: !hasPoppler() && 'poppler-utils no está instalado' },
  () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-test-'))
    const pdfPath = path.join(dir, 'first-page-only.pdf')
    renderFixture(pdfPath, ['portrait', 'firstPageOnly', '2'])

    const fullText = execFileSync('pdftotext', [pdfPath, '-'], { encoding: 'utf8' })
    assert.equal(countOccurrences(fullText, HEADER_TEXT), 0, `"${HEADER_TEXT}" no debería aparecer en ninguna hoja`)
  },
)

test(
  'header="firstPageOnly" no agrega hojas de más respecto de "afterFirstPage" con el mismo contenido',
  { skip: !hasPoppler() && 'poppler-utils no está instalado' },
  () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-test-'))
    const firstPageOnlyPath = path.join(dir, 'first-page-only.pdf')
    const afterFirstPagePath = path.join(dir, 'after-first-page.pdf')
    renderFixture(firstPageOnlyPath, ['portrait', 'firstPageOnly', '2'])
    renderFixture(afterFirstPagePath, ['portrait', 'afterFirstPage', '2'])

    assert.ok(
      pageCount(firstPageOnlyPath) <= pageCount(afterFirstPagePath),
      `firstPageOnly dio ${pageCount(firstPageOnlyPath)} hojas, afterFirstPage dio ${pageCount(afterFirstPagePath)} -- no debería dar más`,
    )
  },
)

test(
  'header="firstPageOnly": el PDF generado solo usa Encode Sans',
  { skip: !hasPoppler() && 'poppler-utils no está instalado' },
  () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-test-'))
    const pdfPath = path.join(dir, 'first-page-only.pdf')
    renderFixture(pdfPath, ['portrait', 'firstPageOnly', '2'])

    const fonts = execFileSync('pdffonts', [pdfPath], { encoding: 'utf8' })
    const fontLines = fonts
      .split('\n')
      .slice(2)
      .map((l) => l.trim())
      .filter(Boolean)
    assert.ok(fontLines.length > 0, 'no se detectó ninguna fuente embebida')
    for (const line of fontLines) {
      assert.match(line, /^[A-Z]+\+EncodeSans-/, `fuente inesperada (no Encode Sans): ${line}`)
    }
  },
)
