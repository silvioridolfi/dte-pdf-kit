// Pedido v0.7.0, punto 4: DataTable con groupBy + subtotal, sin filas
// huérfanas ni título solo al pie de la hoja, columnas numéricas a la
// derecha.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

function hasTools() {
  try {
    execFileSync('pdftotext', ['-v'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}
const skip = () => !hasTools() && 'poppler-utils no está instalado'
const dir = mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-test-'))

function render(filler, modo = 'grupos') {
  const pdf = path.join(dir, `t-${filler}-${modo}.pdf`)
  execFileSync('node', [path.join(import.meta.dirname, 'fixtures', 'table-groups.mjs'), pdf, String(filler), modo], { stdio: 'inherit' })
  const pages = Number(execFileSync('pdfinfo', [pdf], { encoding: 'utf8' }).match(/Pages:\s+(\d+)/)[1])
  return Array.from({ length: pages }, (_, i) =>
    execFileSync('pdftotext', ['-layout', '-f', String(i + 1), '-l', String(i + 1), pdf, '-'], { encoding: 'utf8' })
      .split('\n').map((l) => l.trim()).filter(Boolean),
  )
}
const FILLERS = [0, 90, 200, 331, 420, 507, 580, 640, 668, 690, 712, 735]

test('groupBy: un encabezado por grupo y su subtotal, con los totales correctos', { skip: skip() }, () => {
  const text = render(0).flat().join('\n')
  for (let g = 0; g < 8; g++) assert.match(text, new RegExp(`GRUPO_${g} \\(\\d+ filas\\)`))
  assert.match(text, /GRUPO_1 \(1 filas\)/)
  assert.equal((text.match(/Subtotal/g) ?? []).length, 8)
  // grupo 1: una sola fila 200 + 0*1111 => subtotal 200
  const lines = text.split('\n')
  const idx = lines.findIndex((l) => l.startsWith('Fila 1.00'))
  assert.match(lines[idx + 1], /Subtotal\s+200$/)
})

test('sin relleno ni orden raro: nunca una fila suelta, nunca un grupo/título huérfano al pie (barrido de posiciones)', { skip: skip() }, () => {
  for (const filler of FILLERS) {
    const pages = render(filler)
    pages.forEach((lines, p) => {
      const rowCount = lines.filter((l) => /^Fila \d/.test(l)).length
      assert.ok(rowCount === 0 || rowCount >= 2, `relleno ${filler}, hoja ${p + 1}: ${rowCount} fila(s) suelta(s)`)
      // la última línea de contenido de la hoja no puede ser un encabezado de grupo ni el título
      const content = lines.filter((l) => !/^\d+ ?\/ ?\d+$/.test(l) && !/Dirección|Tecnología|Gobierno|Buenos|CULTURA|EDUCACION/i.test(l))
      const last = content[content.length - 1] ?? ''
      assert.ok(!/^GRUPO_\d/.test(last), `relleno ${filler}, hoja ${p + 1}: termina en un encabezado de grupo`)
      assert.ok(!/TITULO_TABLA/.test(last), `relleno ${filler}, hoja ${p + 1}: el título quedó solo al pie`)
    })
    // el encabezado de la tabla repite en cada hoja donde hay filas
    pages.forEach((lines, p) => {
      if (lines.some((l) => /^Fila \d/.test(l))) assert.ok(lines.some((l) => /Col A/.test(l)), `relleno ${filler}, hoja ${p + 1}: falta el encabezado`)
    })
    // y no se pierde ninguna fila
    assert.equal(pages.flat().filter((l) => /^Fila \d/.test(l)).length, 68, `relleno ${filler}: filas perdidas`)
  }
})

test('tabla sin grupos: misma garantía y las columnas numéricas quedan alineadas a la derecha', { skip: skip() }, () => {
  for (const filler of [0, 400, 700]) {
    const pages = render(filler, 'plana')
    pages.forEach((lines, p) => {
      const n = lines.filter((l) => /^Fila \d/.test(l)).length
      assert.ok(n === 0 || n >= 2, `relleno ${filler}, hoja ${p + 1}: ${n} fila(s)`)
    })
  }
  const pdf = path.join(dir, 't-0-plana.pdf')
  const xml = execFileSync('pdftotext', ['-bbox', '-f', '1', '-l', '1', pdf, '-'], { encoding: 'utf8' })
  const xs = [...xml.matchAll(/<word xMin="[\d.]+" yMin="[\d.]+" xMax="([\d.]+)" yMax="[\d.]+">(\d{3,})<\/word>/g)].map((m) => +m[1])
  assert.ok(xs.length > 10)
  assert.ok(Math.max(...xs) - Math.min(...xs) < 1, `los números terminan en x distintos: ${Math.min(...xs)}..${Math.max(...xs)}`)
})
