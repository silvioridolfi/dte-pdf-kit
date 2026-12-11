// Regenera las capturas de las piezas "estilo presentación" en
// docs/screenshots/ a partir del fixture del informe de ejemplo
// (tests/fixtures/annual-report.tsx). Requiere `npm run build`,
// `node scripts/build-test-fixtures.mjs` y poppler-utils (pdftoppm).
import { execFileSync } from 'node:child_process'
import { mkdtempSync, renameSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const root = path.join(import.meta.dirname, '..')
const out = path.join(root, 'docs', 'screenshots')
const fixture = path.join(root, 'tests', 'fixtures', 'annual-report.mjs')

// hoja del informe de ejemplo -> nombre de la captura
const SHOTS = {
  1: 'cover',
  2: 'table-of-contents',
  3: 'big-numbers',
  4: 'section-opener',
  8: 'team-cards',
  9: 'closing',
}

for (const variant of ['gradient', 'light']) {
  const dir = mkdtempSync(path.join(tmpdir(), 'dte-pdf-kit-shots-'))
  const pdf = path.join(dir, 'report.pdf')
  execFileSync('node', [fixture, pdf, variant, 'landscape'], { stdio: 'inherit' })
  for (const [page, name] of Object.entries(SHOTS)) {
    if (variant === 'light' && page === '2') continue // el índice y el equipo no tienen variante
    if (variant === 'light' && page === '8') continue
    const prefix = path.join(dir, `p${page}`)
    execFileSync('pdftoppm', ['-r', '60', '-f', page, '-l', page, '-png', '-singlefile', pdf, prefix])
    const suffix = variant === 'light' ? '-light' : ''
    renameSync(`${prefix}.png`, path.join(out, `${name}${suffix}-landscape.png`))
  }
}
console.log('OK -- capturas en docs/screenshots/')
