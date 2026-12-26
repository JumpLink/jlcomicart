type Child = Node | string | null | undefined | false
type Props = Record<string, string | number | boolean | EventListener | undefined>

/** Small element builder: `on…` props become listeners, everything else an attribute. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (typeof v === 'function') el.addEventListener(k.slice(2), v)
    else if (v === true) el.setAttribute(k, '')
    else if (v !== false && v !== undefined) el.setAttribute(k, String(v))
  }
  el.append(...children.filter((c): c is Node | string => !!c || c === ''))
  return el
}

const PATHS = {
  rooms: 'M4 21V9l8-6 8 6v12M9 21v-7h6v7',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 21 21',
  marks: 'M7 3.5h10a1 1 0 0 1 1 1V21l-6-4.5L6 21V4.5a1 1 0 0 1 1-1',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v5.5M12 7.5v.1',
  hints: 'M9 18h6M10 21h4M8 15a6 6 0 1 1 8 0c-.7.6-1 1.300-1 3H9c0-1.700-.3-2.400-1-3',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M5 5l14 14M19 5 5 19',
  left: 'M15 4l-8 8 8 8',
  right: 'M9 4l8 8-8 8',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
}
export function icon(name: keyof typeof PATHS): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  const p = document.createElementNS(ns, 'path')
  p.setAttribute('d', PATHS[name])
  svg.append(p)
  return svg
}

/** matrix3d that maps a w×h box onto four corners (px), clockwise from top left. */
export function quadMatrix(w: number, hgt: number, q: readonly (readonly [number, number])[]): string {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q as [[number, number], [number, number], [number, number], [number, number]]
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3
  const dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3
  const det = dx1 * dy2 - dx2 * dy1
  const g = (sx * dy2 - dx2 * sy) / det
  const k = (dx1 * sy - sx * dy1) / det
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3
  const d = y1 - y0 + g * y1, e = y3 - y0 + k * y3
  return `matrix3d(${[a / w, d / w, 0, g / w, b / hgt, e / hgt, 0, k / hgt, 0, 0, 1, 0, x0, y0, 0, 1].join(',')})`
}
