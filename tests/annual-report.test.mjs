// Pedido v0.6.0: piezas "estilo presentación" para el informe anual
// (CoverPage, TableOfContents, SectionOpener, BigNumbersPage,
// TeamCards, Timeline, ClosingPage). Medido con pdftotext -bbox,
// pdfinfo, pdffonts y pdftoppm sobre PDF generados con el kit.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import * as kit from '../dist/index.js'

const { footer, pageMargins } = kit
const MM = 72 / 25.4
const NEW_PIECES = ['CoverPage', 'TableOfContents', 'SectionOpener', 'BigNumbersPage', 'TeamCards', 'Timeline', 'ClosingPage']

function hasTools() {
  try {
    for (const t of ['pdftotext', 'pdftoppm', 'pdfinfo', 'pdffonts']) execFileSync(t, ['-v'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}
const skip = () => !hasTools() && 'poppler-utils no está instalado'

function render(fixture, args) {
  const dir = mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-test-'))
  const pdf = path.join(dir, 'out.pdf')
  execFileSync('node', [path.join(import.meta.dirname, 'fixtures', `${fixture}.mjs`), pdf, ...args], { stdio: 'inherit' })
  return pdf
}

function info(pdf) {
  const n = Number(execFileSync('pdfinfo', [pdf], { encoding: 'utf8' }).match(/^Pages:\s+(\d+)/m)[1])
  const sizes = execFileSync('pdfinfo', ['-f', '1', '-l', String(n), pdf], { encoding: 'utf8' })
  const pages = [...sizes.matchAll(/Page\s+(\d+) size:\s+([\d.]+) x ([\d.]+) pts/g)].map((m) => ({ w: Number(m[2]), h: Number(m[3]) }))
  return { n, pages }
}

function words(pdf, page) {
  const xml = execFileSync('pdftotext', ['-bbox', '-f', String(page), '-l', String(page), pdf, '-'], { encoding: 'utf8' })
  return [...xml.matchAll(/<word xMin="(-?[\d.]+)" yMin="(-?[\d.]+)" xMax="(-?[\d.]+)" yMax="(-?[\d.]+)">([^<]*)<\/word>/g)].map(
    (m) => ({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], t: m[5] }),
  )
}

function text(pdf, page) {
  return execFileSync('pdftotext', ['-layout', '-f', String(page), '-l', String(page), pdf, '-'], { encoding: 'utf8' })
}

// Rasteriza una hoja a baja resolución y devuelve {w,h,px(x,y)->[r,g,b], mean}.
function raster(pdf, page) {
  const prefix = path.join(mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-px-')), 'p')
  execFileSync('pdftoppm', ['-r', '30', '-f', String(page), '-l', String(page), '-singlefile', pdf, prefix])
  const buf = readFileSync(`${prefix}.ppm`)
  const m = buf.toString('latin1', 0, 30).match(/^P6\s+(\d+)\s+(\d+)\s+255\s/)
  const w = Number(m[1])
  const h = Number(m[2])
  const data = buf.subarray(m[0].length)
  const px = (x, y) => [data[(y * w + x) * 3], data[(y * w + x) * 3 + 1], data[(y * w + x) * 3 + 2]]
  let sum = 0
  for (let i = 0; i < data.length; i += 3) sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
  return { w, h, px, mean: sum / (data.length / 3) }
}

const isDark = ([r, g, b]) => Math.min(r, g, b) < 150

test('el paquete exporta las 7 piezas nuevas', () => {
  for (const name of NEW_PIECES) assert.equal(typeof kit[name], 'function', `falta exportar ${name}`)
})

for (const orientation of ['landscape', 'portrait']) {
  const W = orientation === 'landscape' ? 841.89 : 595.28
  const H = orientation === 'landscape' ? 595.28 : 841.89

  for (const variant of ['gradient', 'light']) {
    test(`informe de ejemplo (${variant}, ${orientation}): 8 a 12 hojas, todas en la orientación pedida, solo Encode Sans`, { skip: skip() }, () => {
      const pdf = render('annual-report', [variant, orientation])
      const { n, pages } = info(pdf)
      assert.ok(n >= 8 && n <= 12, `dio ${n} hojas`)
      for (const [i, p] of pages.entries()) {
        assert.ok(Math.abs(p.w - W) < 1 && Math.abs(p.h - H) < 1, `hoja ${i + 1}: ${p.w}x${p.h}, se esperaba ${W}x${H}`)
      }
      const fonts = execFileSync('pdffonts', [pdf], { encoding: 'utf8' }).split('\n').slice(2).map((l) => l.trim()).filter(Boolean)
      assert.ok(fonts.length > 0)
      for (const l of fonts) assert.match(l, /^[A-Z]+\+EncodeSans-/, `fuente inesperada: ${l}`)
    })

    test(`informe de ejemplo (${variant}, ${orientation}): nada se sale de la hoja ni pisa el pie`, { skip: skip() }, () => {
      const pdf = render('annual-report', [variant, orientation])
      const { n } = info(pdf)
      const logoTop = H - footer.logoBottom - footer.logoHeight
      for (let p = 1; p <= n; p++) {
        const ws = words(pdf, p)
        assert.ok(ws.length > 0, `hoja ${p} sin texto`)
        const t = text(pdf, p)
        const isContentPage = t.includes('PIE_TEST')
        for (const w of ws) {
          assert.ok(w.x0 >= 0 && w.x1 <= W && w.y0 >= 0 && w.y1 <= H, `hoja ${p}: "${w.t}" fuera de la hoja`)
          const margin = isContentPage ? pageMargins.side - 1 : 8 * MM
          assert.ok(w.x0 >= margin && w.x1 <= W - margin, `hoja ${p}: "${w.t}" invade el margen lateral (${w.x0.toFixed(1)}..${w.x1.toFixed(1)})`)
          if (!isContentPage) assert.ok(w.y0 >= 8 * MM && w.y1 <= H - 8 * MM, `hoja ${p}: "${w.t}" a menos de 8mm del borde`)
        }
        if (isContentPage) {
          const content = ws.filter((w) => w.y0 < logoTop - 1.5 * MM)
          const pie = ws.filter((w) => w.y0 >= logoTop - 1.5 * MM)
          for (const w of pie) assert.ok(/^(PIE_TEST|\d+|\/)$/.test(w.t), `hoja ${p}: "${w.t}" en la zona del pie`)
          const bottom = Math.max(...content.map((w) => w.y1))
          assert.ok(bottom <= logoTop - 3 * MM + 0.5, `hoja ${p}: el contenido llega a y=${bottom}, el logo del pie arranca en ${logoTop}`)
        } else {
          assert.ok(!/\d+ \/ \d+/.test(t), `hoja ${p} (a sangre) no debería tener numeración de hoja`)
        }
      }
    })
  }

  test(`CoverPage gradient (${orientation}): degradé a sangre -- las 4 esquinas están pintadas, sin pie ni numeración`, { skip: skip() }, () => {
    const pdf = render('annual-report', ['gradient', orientation])
    const r = raster(pdf, 1)
    // Inset de 2px (~5pt): pdftoppm redondea el tamaño hacia arriba y la
    // última fila/columna es en parte "afuera" de la hoja.
    for (const [x, y] of [[2, 2], [r.w - 3, 2], [2, r.h - 3], [r.w - 3, r.h - 3]]) {
      assert.ok(isDark(r.px(x, y)), `esquina (${x},${y}) = ${r.px(x, y)} -- debería estar pintada (full-bleed)`)
    }
    const t = text(pdf, 1).replace(/\s+/g, ' ')
    assert.match(t, /Informe anual del equipo territorial/)
    assert.match(t, /Región 1 · Informe anual 2026 · Equipo territorial/)
    assert.match(t, /Enero a diciembre de 2026/)
    assert.match(t, /Emitido el 11 de diciembre de 2026/)
    assert.ok(!/\d+ \/ \d+/.test(t), 'la portada no lleva numeración')
  })

  test(`variant="light" (${orientation}): fondo blanco con banda arriba -- bastante más claro que el degradé`, { skip: skip() }, () => {
    const dark = render('annual-report', ['gradient', orientation])
    const light = render('annual-report', ['light', orientation])
    for (const page of [1, 3, 9]) {
      const d = raster(dark, page)
      const l = raster(light, page)
      assert.ok(l.mean > d.mean + 50, `hoja ${page}: luminancia media light=${l.mean.toFixed(0)} vs gradient=${d.mean.toFixed(0)}`)
      assert.ok(isDark(l.px(1, 1)), `hoja ${page} light: la banda de arriba debería estar pintada`)
      const [r, g, b] = l.px(l.w - 2, l.h - 2)
      assert.ok(r > 235 && g > 235 && b > 235, `hoja ${page} light: la esquina inferior debería ser blanca (${r},${g},${b})`)
    }
  })

  test(`SectionOpener (${orientation}): una tabla corta debajo no fuerza otra hoja, y el índice/equipo/cierre aparecen`, { skip: skip() }, () => {
    const pdf = render('annual-report', ['gradient', orientation])
    const sec = text(pdf, 4)
    assert.match(sec, /Clubes de Tecnología/)
    assert.match(sec, /Fila corta 4/, 'la tabla corta debería entrar en la misma hoja que la apertura')
    assert.match(sec, /Acciones realizadas/)
    assert.ok(!text(pdf, 5).includes('Clubes de Tecnología'), 'la sección 1 no debería seguir en la hoja 5')
    const toc = text(pdf, 2)
    assert.match(toc, /01/)
    assert.match(toc, /Clubes de Tecnología/)
    assert.match(toc, /hoja\s*4/i)
    const team = text(pdf, 8)
    for (let i = 1; i <= 12; i++) assert.ok(team.includes(`Persona${i} `) || team.includes(`Persona${i}\n`) || new RegExp(`Persona${i}\\b`).test(team), `falta Persona${i} en la hoja del equipo`)
    assert.match(sec, /Ene/, 'la línea de tiempo (mes a mes) debería estar en la hoja de la sección 1')
    assert.match(sec, /Dic/)
    assert.match(text(pdf, 9), /Gracias/)
  })

  test(`casos borde (${orientation}): datos vacíos, NaN y textos larguísimos renderizan y nada se sale de la hoja`, { skip: skip() }, () => {
    const pdf = render('annual-report-edge', [orientation])
    const { n } = info(pdf)
    for (let p = 1; p <= n; p++) {
      for (const w of words(pdf, p)) {
        assert.ok(w.x0 >= 0 && w.x1 <= W + 0.5 && w.y0 >= 0 && w.y1 <= H + 0.5, `hoja ${p}: "${w.t}" fuera de la hoja (${w.x0.toFixed(1)},${w.y0.toFixed(1)})`)
      }
    }
    const all = execFileSync('pdftotext', [pdf, '-'], { encoding: 'utf8' })
    assert.ok(!/NaN|undefined|Infinity/.test(all), 'no debería haber NaN/undefined/Infinity en el texto')
    const fonts = execFileSync('pdffonts', [pdf], { encoding: 'utf8' }).split('\n').slice(2).map((l) => l.trim()).filter(Boolean)
    for (const l of fonts) assert.match(l, /^[A-Z]+\+EncodeSans-/, `fuente inesperada: ${l}`)
  })
}

test('los tokens de contraste: blanco y skyLight sobre los extremos del degradé cumplen 4,5:1', () => {
  const { colors, contrastRatio } = kit
  for (const bg of [colors.navyDeep, colors.navy]) {
    assert.ok(contrastRatio(colors.white, bg) >= 4.5)
    assert.ok(contrastRatio(colors.skyLight, bg) >= 4.5)
  }
  assert.ok(contrastRatio(colors.white, colors.magenta) >= 4.5, 'blanco sobre magenta')
})

// ---- slot `logo` (logos de programa que pasa la app) ----------------
function makeLogo() {
  const dir = mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-logo-'))
  const file = path.join(dir, 'logo.png')
  execFileSync('convert', ['-size', '400x200', 'xc:#5B2A86', file])
  return file
}

function imageCount(pdf, page) {
  const out = execFileSync('pdfimages', ['-list', '-f', String(page), '-l', String(page), pdf], { encoding: 'utf8' })
  return out.split('\n').slice(2).filter((l) => l.trim()).length
}

for (const variant of ['gradient', 'light']) {
  for (const orientation of ['landscape', 'portrait']) {
    test(`logo (${variant}, ${orientation}): se dibuja en la portada y en la apertura, y el texto de la banda no lo pisa`, { skip: skip() }, () => {
      const logo = makeLogo()
      const withLogo = render('annual-report-logo', [variant, orientation, logo])
      const without = render('annual-report-logo', [variant, orientation, ''])
      const W = orientation === 'landscape' ? 841.89 : 595.28
      assert.ok(imageCount(withLogo, 1) > imageCount(without, 1), 'la portada debería tener una imagen más con `logo`')
      assert.ok(imageCount(withLogo, 2) > imageCount(without, 2), 'la apertura debería tener una imagen más con `logo`')

      // ficha de la apertura: borde izquierdo = W - margen - padding de la banda - ancho de la ficha
      const chipLeft = W - pageMargins.side - 7 * MM - 30 * MM
      const bandWords = new Set(['Titulo', 'muy', 'largo', 'ocupando', 'varias', 'palabras', 'para', 'forzar', 'cortes', 'de', 'linea', 'dentro', 'la', 'banda'])
      const ws = words(withLogo, 2).filter((w) => bandWords.has(w.t))
      assert.ok(ws.length > 0)
      for (const w of ws) assert.ok(w.x1 <= chipLeft, `"${w.t}" llega a x=${w.x1.toFixed(1)}, la ficha del logo arranca en ${chipLeft.toFixed(1)}`)
      for (let p = 1; p <= 2; p++) for (const w of words(withLogo, p)) assert.ok(w.x0 >= 0 && w.x1 <= W && w.y0 >= 0, `hoja ${p}: "${w.t}" fuera de la hoja`)
    })
  }
}
