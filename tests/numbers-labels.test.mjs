// Pedido v0.7.0, punto 1: formato es-AR, cifras tabulares, etiquetas que
// nunca se cortan con "…", y KpiCard con trend/sparkline.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { formatNumber, formatPercent, isNumericText, fontFor, wrapLabel, fitsInWidth, colors, contrastRatio, fontFamilyTabular } from '../dist/index.js'

function hasTools() {
  try {
    for (const t of ['pdftotext', 'pdftoppm', 'pdffonts']) execFileSync(t, ['-v'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}
const skip = () => !hasTools() && 'poppler-utils no está instalado'

function render(caso) {
  const dir = mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-test-'))
  const pdf = path.join(dir, 'out.pdf')
  execFileSync('node', [path.join(import.meta.dirname, 'fixtures', 'numbers-labels.mjs'), pdf, caso], { stdio: 'inherit' })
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
// Cuenta píxeles cerca de `hex` en la franja horizontal [x0,x1) (fracción del ancho).
function countNear(img, hex, x0, x1, tol = 40) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  let n = 0
  for (let y = 0; y < img.h; y++)
    for (let x = Math.floor(img.w * x0); x < Math.floor(img.w * x1); x++) {
      const i = (y * img.w + x) * 3
      if (Math.abs(img.data[i] - r) < tol && Math.abs(img.data[i + 1] - g) < tol && Math.abs(img.data[i + 2] - b) < tol) n++
    }
  return n
}

test('formatNumber: es-AR, separador de miles también en 4 dígitos', () => {
  assert.equal(formatNumber(1861), '1.861')
  assert.equal(formatNumber(999), '999')
  assert.equal(formatNumber(0), '0')
  assert.equal(formatNumber(1234567), '1.234.567')
  assert.equal(formatNumber(1234567.891), '1.234.567,89')
  assert.equal(formatNumber(-1234.5), '-1.234,5')
  assert.equal(formatNumber(12.5, { minDecimals: 2 }), '12,50')
  assert.equal(formatNumber(1000, { minDecimals: 2 }), '1.000,00')
  assert.equal(formatNumber(1.005, { maxDecimals: 0 }), '1')
  assert.equal(formatNumber(-0.001), '0', 'sin "-0"')
  for (const bad of [NaN, Infinity, -Infinity, undefined, null, 'x']) assert.equal(formatNumber(bad), '0')
  assert.equal(formatPercent(12), '12 %')
  assert.equal(formatPercent(8.54, { maxDecimals: 1 }), '8,5 %')
})

test('isNumericText / fontFor: solo textos que son un número usan la familia tabular', () => {
  for (const t of ['1', '1.861', '12 %', '-8,5', '+12 %', '03', '12/05', '2026']) assert.equal(isNumericText(t), true, t)
  for (const t of ['', 'abc', 'Hoja 4', '12 de mayo', '.', '%', '1 a 3']) assert.equal(isNumericText(t), false, t)
  assert.equal(fontFor('1.861'), fontFamilyTabular)
  assert.equal(fontFor('Texto'), 'Encode Sans')
  assert.equal(fontFor(undefined), 'Encode Sans')
})

test('wrapLabel: nunca corta con "…", cada renglón entra, y una palabra larguísima se parte con guion', () => {
  const style = { size: 8, weight: 500 }
  for (const [text, width] of [
    ['Establecimientos educativos acompañados por el equipo', 60],
    ['Institucionalización', 25],
    ['a b c d e f g h i j k l', 20],
    ['Una frase normal que entra en dos renglones', 120],
  ]) {
    const { lines, size } = wrapLabel(text, width, style, { maxLines: 2, minSize: 5.5 })
    assert.ok(lines.length > 0)
    assert.ok(size <= style.size && size >= 5.5 - 1e-6 || lines.length > 0)
    for (const l of lines) {
      assert.ok(!l.includes('…'), `"${l}" no debería tener "…"`)
      assert.ok(fitsInWidth(l, width, { ...style, size }), `"${l}" (${size}pt) no entra en ${width}pt`)
    }
    // no se pierde ninguna letra
    assert.equal(lines.join('').replace(/[-\s]/g, ''), text.replace(/[-\s]/g, ''))
  }
  assert.deepEqual(wrapLabel('   ', 100, style).lines, [])
  // si entra a tamaño completo, no se achica
  assert.equal(wrapLabel('Corto', 200, style).size, 8)
})

test('contraste de los colores de tendencia sobre cardBg', () => {
  assert.ok(contrastRatio(colors.successText, colors.cardBg) >= 4.5)
  assert.ok(contrastRatio(colors.danger, colors.cardBg) >= 4.5)
  assert.ok(contrastRatio(colors.textMuted, colors.cardBg) >= 4.5)
})

test('cifras tabulares: 111 y 888 miden lo mismo, y los números se formatean en es-AR', { skip: skip() }, () => {
  const pdf = render('tabular')
  const ws = words(pdf)
  const w = (t) => ws.find((x) => x.t === t)
  const a = w('111')
  const b = w('888')
  assert.ok(a && b, 'faltan 111/888')
  assert.ok(Math.abs((a.x1 - a.x0) - (b.x1 - b.x0)) < 0.05, `111 mide ${a.x1 - a.x0} y 888 mide ${b.x1 - b.x0}: no son tabulares`)
  const t = text(pdf)
  assert.match(t, /^\s*1\.861\s*$/m, 'el número 1861 debería salir como 1.861')
  assert.match(t, /1\.234\.567,89/)
  // "Texto normal 111": el 111 dentro de un texto NO es tabular (queda en Encode Sans a secas)
  const fonts = execFileSync('pdffonts', [pdf], { encoding: 'utf8' }).split('\n').slice(2).map((l) => l.trim()).filter(Boolean)
  for (const l of fonts) assert.match(l, /^[A-Z]+\+EncodeSans-/, `fuente inesperada: ${l}`)
})

test('KpiCard y TeamCards: ninguna etiqueta se corta con "…" y las palabras salen completas', { skip: skip() }, () => {
  const pdf = render('etiquetas')
  const t = text(pdf)
  assert.ok(!t.includes('…'), 'no debería haber "…" en ninguna parte')
  const flat = t.replace(/\s+/g, ' ')
  for (const word of ['Establecimientos', 'Institucionalización', 'Instituciones', 'Encuentros', 'Asistentes', 'acompañados', 'profesionalizantes', 'Facilitador/a']) {
    assert.ok(flat.includes(word), `falta la palabra completa "${word}"`)
  }
  assert.ok(flat.includes('1.861') && flat.includes('1.866'), 'los valores numéricos se formatean en es-AR')
  // el nombre larguísimo se parte con guion en vez de cortarse: no pierde letras
  const compact = flat.replace(/[-\s]/g, '')
  assert.ok(compact.includes('Apellidoextraordinariamentelargo'), 'el apellido largo perdió letras')
  for (const w of words(pdf)) assert.ok(w.x0 >= 0 && w.x1 <= 595.5, `"${w.t}" fuera de la hoja`)
})

test('KpiCard trend: texto formateado y color por signo (verde sube, rojo baja, gris igual)', { skip: skip() }, () => {
  const pdf = render('trend')
  const flat = text(pdf).replace(/\s+/g, ' ')
  assert.ok(flat.includes('+12 %'), flat)
  assert.ok(flat.includes('-8,5 %'), flat)
  assert.match(flat, /\b0 ?%/)
  assert.ok(flat.includes('vs 2025'))
  assert.ok(!/[▲▼]/.test(flat), 'las flechas se dibujan como forma, no como glifo')
  const img = raster(pdf)
  const green = (a, b) => countNear(img, '#157A44', a, b)
  const red = (a, b) => countNear(img, '#C0392B', a, b)
  assert.ok(green(0, 0.34) > 30 && red(0, 0.34) < 5, 'la 1ª tarjeta (sube) debería ser verde')
  assert.ok(red(0.34, 0.67) > 30 && green(0.34, 0.67) < 5, 'la 2ª tarjeta (baja) debería ser roja')
  assert.ok(green(0.67, 1) < 5 && red(0.67, 1) < 5, 'la 3ª tarjeta (igual) no es ni verde ni roja')
})

test('KpiCard sparkline: dibuja la línea y sin ella la tarjeta queda igual que antes', { skip: skip() }, () => {
  const pdf = render('spark')
  const img = raster(pdf)
  // El acento (navy) de la tarjeta "Con línea" tiene más píxeles que el de "Sin línea" por la sparkline.
  const withLine = countNear(img, '#06466E', 0, 0.5, 30)
  const without = countNear(img, '#06466E', 0.5, 1, 30)
  assert.ok(withLine > without + 20, `con línea=${withLine}, sin línea=${without}`)
})
