import { G, Path, Circle } from '@react-pdf/renderer'
import { colors } from './tokens.js'

/** Motivo gráfico de fondo de las piezas a sangre: `circles` (los dos
 * círculos grandes de siempre), `dots` (grilla de puntos), `circuit`
 * (líneas de circuito) o `none`. Todos son vectores livianos -- una
 * sola `Path` los puntos y otra las líneas -- y muy sutiles (blanco al
 * 6-14 %). */
export type PresentationMotif = 'circles' | 'dots' | 'circuit' | 'none'

/** Subpaths de cuadraditos de `dot` pt en una grilla de paso `step`
 * dentro de la caja (x, y, w, h). Determinístico. */
export function dotGridPath(x: number, y: number, w: number, h: number, step = 14, dot = 1.7): string {
  const parts: string[] = []
  for (let cy = y + step / 2; cy < y + h; cy += step) {
    for (let cx = x + step / 2; cx < x + w; cx += step) {
      parts.push(`M${(cx - dot / 2).toFixed(2)} ${(cy - dot / 2).toFixed(2)}h${dot}v${dot}h${-dot}z`)
    }
  }
  return parts.join('')
}

/** Líneas de circuito dentro de la caja: `traces` caminos que salen
 * del borde derecho yendo a la izquierda con tramos horizontales y
 * diagonales a 45°, y los nodos (cuadraditos) donde terminan.
 * Determinístico (generador congruencial propio, sin `Math.random`). */
export function circuitPaths(x: number, y: number, w: number, h: number, traces = 9): { lines: string; nodes: { cx: number; cy: number }[] } {
  let seed = 20260
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    return seed / 0x7fffffff
  }
  const lanes = traces + 1
  const lines: string[] = []
  const nodes: { cx: number; cy: number }[] = []
  for (let t = 0; t < traces; t++) {
    let cx = x + w
    let cy = y + ((t + 1) / lanes) * h
    const d = [`M${cx.toFixed(1)} ${cy.toFixed(1)}`]
    const segments = 2 + Math.floor(rnd() * 3)
    for (let s = 0; s < segments; s++) {
      cx -= w * (0.08 + rnd() * 0.16)
      d.push(`H${Math.max(x, cx).toFixed(1)}`)
      cx = Math.max(x, cx)
      if (rnd() < 0.7 && cx - x > 20) {
        const dy = (rnd() < 0.5 ? -1 : 1) * (10 + rnd() * 18)
        const ny = Math.min(y + h, Math.max(y, cy + dy))
        const dx = Math.abs(ny - cy)
        cx = Math.max(x, cx - dx)
        cy = ny
        d.push(`L${cx.toFixed(1)} ${cy.toFixed(1)}`)
      }
    }
    lines.push(d.join(''))
    nodes.push({ cx, cy })
  }
  return { lines: lines.join(''), nodes }
}

/**
 * Dibuja el motivo adentro de un `<Svg>` de `width` x `height` (el
 * fondo de la pieza). `dots` y `circuit` ocupan la parte derecha
 * (`reach`, 52 % del ancho por defecto) para no competir con el texto.
 */
export function Motif({ motif, width, height, color = colors.white }: { motif: PresentationMotif; width: number; height: number; color?: string }) {
  if (motif === 'none') return null
  if (motif === 'circles') {
    return (
      <G>
        <Circle cx={width * 0.93} cy={height * 0.2} r={height * 0.55} fill={color} fillOpacity={0.06} />
        <Circle cx={width * 0.78} cy={height * 1.02} r={height * 0.36} fill={color} fillOpacity={0.05} />
      </G>
    )
  }
  const margin = Math.min(14, height * 0.08)
  const x = width * 0.48
  const boxW = width * 0.52 - margin
  const boxY = margin
  const boxH = height - 2 * margin
  if (motif === 'dots') {
    return <Path d={dotGridPath(x, boxY, boxW, boxH)} fill={color} fillOpacity={0.14} />
  }
  const { lines, nodes } = circuitPaths(x, boxY, boxW, boxH)
  const nodePath = nodes.map((n) => `M${(n.cx - 2).toFixed(1)} ${(n.cy - 2).toFixed(1)}h4v4h-4z`).join('')
  return (
    <G>
      <Path d={lines} stroke={color} strokeOpacity={0.16} strokeWidth={0.8} fill="none" />
      <Path d={nodePath} fill={color} fillOpacity={0.3} />
    </G>
  )
}
