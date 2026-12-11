import { chartContour, colors, contrastRatio, tint } from './tokens.js'

/** Camino SVG de un sector de anillo entre los ángulos `a0` y `a1`
 * (en vueltas, 0 = las 12 en punto, sentido horario). Una vuelta
 * completa se dibuja en dos mitades -- un arco SVG de 360° colapsa. */
export function ringSectorPath(cx: number, cy: number, rOuter: number, rInner: number, a0: number, a1: number): string {
  if (a1 - a0 >= 0.9999) {
    const half = (a: number, b: number) => ringSectorPath(cx, cy, rOuter, rInner, a, b)
    return `${half(0, 0.5)} ${half(0.5, 1 - 1e-6)}`
  }
  const pt = (r: number, a: number) => {
    const t = a * 2 * Math.PI
    return `${(cx + r * Math.sin(t)).toFixed(3)} ${(cy - r * Math.cos(t)).toFixed(3)}`
  }
  const large = a1 - a0 > 0.5 ? 1 : 0
  return [
    `M ${pt(rOuter, a0)}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${pt(rOuter, a1)}`,
    `L ${pt(rInner, a1)}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${pt(rInner, a0)}`,
    'Z',
  ].join(' ')
}

/** Color de la celda de un `HeatGrid`: mezcla de `base` con blanco, de
 * un 8 % (valor mínimo) a un 100 % (máximo). */
export function heatColor(base: string, intensity: number): string {
  const k = Math.min(1, Math.max(0, intensity))
  let color = tint(base, 0.08 + 0.92 * k)
  // En los tonos medios ni el texto claro ni el oscuro llegan a 4,5:1:
  // se oscurece el fondo (acercándolo al navy) hasta que alguno llegue.
  for (let i = 0; i < 6 && contrastRatio(color, readableOn(color)) < 4.5; i++) color = chartContour(color)
  return color
}

/** Texto legible sobre `background`: el de mayor contraste entre
 * blanco, navy y el texto base (en los tonos medios ni blanco ni navy
 * llegan a 4,5:1, el texto base sí). */
export function readableOn(background: string): string {
  return [colors.white, colors.navy, colors.text].reduce((best, c) => (contrastRatio(background, c) > contrastRatio(background, best) ? c : best))
}
