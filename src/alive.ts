import { h } from './dom'
import type { SceneId } from './scenes'

/** How a part of the painting moves. All of it is the painting itself, bent a little; nothing is drawn over it. */
const enum Kind { Fire, Breathe, Sway, Blink, Glitter, Flags }
interface Part { kind: Kind; /** x, y, width, height in percent of the painting. */ box: [number, number, number, number]; amount: number; phase?: number }

const lamps: Part[] = [
  { kind: Kind.Fire, box: [23.3, 7.6, 2.1, 5.2], amount: .35 },
  { kind: Kind.Fire, box: [74.3, 7.6, 2.1, 5.2], amount: .35, phase: 4 },
]
const LIFE: Record<SceneId, Part[]> = {
  strasse: [
    { kind: Kind.Fire, box: [83.6, 37.6, 2.1, 6.2], amount: .35 },
    { kind: Kind.Sway, box: [53, 78, 2.6, 5], amount: .32 },
    { kind: Kind.Blink, box: [51.95, 73.55, 1, 1.15], amount: 1.05, phase: 1.4 },
    { kind: Kind.Glitter, box: [2, 74, 24, 24], amount: 1 },
    { kind: Kind.Glitter, box: [24, 89, 52, 11], amount: 1, phase: 3 },
    { kind: Kind.Glitter, box: [76, 78, 23, 21], amount: 1, phase: 7 },
  ],
  laden: [
    ...lamps,
    { kind: Kind.Breathe, box: [54.4, 51.8, 7.4, 7.6], amount: .32 },
    { kind: Kind.Breathe, box: [44.8, 42.5, 11, 15], amount: .2, phase: 2 },
    { kind: Kind.Blink, box: [48.95, 37, 1.02, 1.3], amount: 1.15 },
    { kind: Kind.Blink, box: [50.59, 37, 1.02, 1.3], amount: 1.15 },
    { kind: Kind.Sway, box: [66, 54, 7, 20.5], amount: .16 },
    { kind: Kind.Flags, box: [6.2, 1, 13.2, 14.6], amount: .22 },
  ],
  galerie: [
    ...lamps,
    { kind: Kind.Breathe, box: [23.4, 69.4, 7.8, 8.2], amount: .32 },
    { kind: Kind.Sway, box: [9.4, 56, 5.6, 28], amount: .16 },
  ],
  barks: [
    ...lamps,
    { kind: Kind.Fire, box: [46.7, 62.6, 6.5, 12.2], amount: 1 },
    { kind: Kind.Glitter, box: [47.2, 74.8, 5.6, 2.8], amount: 2.2, phase: 5 },
  ],
}

type Mote = [x: number, y: number]
/** Small things that fly: sparks, chimney smoke, dust in the light, a gleam on gold. */
const FLYING: Record<SceneId, { spark?: Mote[]; smoke?: Mote[]; dust?: Mote[]; gleam?: Mote[]; clock?: [x: number, y: number, r: number] }> = {
  strasse: { smoke: [[9.2, 10.2], [18.9, 27], [81.6, 22.8], [92.2, 10.4], [74.9, 34]] },
  laden: { dust: [[24, 16], [50, 26], [75, 17]], gleam: [[41.5, 50.6], [52.8, 57.6], [75.4, 27]] },
  galerie: { dust: [[24, 17], [75, 17]], gleam: [[46, 60.5], [90.6, 57.6]] },
  barks: { spark: [[48.6, 68], [49.6, 66], [50.4, 67], [51.3, 69], [49.2, 70], [50.9, 65]], dust: [[24, 17], [75, 17]], gleam: [[27.4, 87.6], [31.6, 88.2], [34.2, 85.8]], clock: [50, 46.96, 1.02] },
}

const VERTEX = `attribute vec2 a; uniform vec4 box; varying vec2 p; varying vec2 uv;
void main() { p = a; uv = box.xy + a * box.zw; gl_Position = vec4(uv.x * 2. - 1., 1. - uv.y * 2., 0., 1.); }`
const FRAGMENT = `precision highp float;
varying vec2 p; varying vec2 uv; uniform sampler2D art; uniform float t, amount, phase; uniform int kind;
float hash(vec2 v) { return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 v) { vec2 i = floor(v), f = fract(v); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float soft(float d, float w) { return smoothstep(0., w, d); }
void main() {
  vec2 e = min(p, 1. - p); vec2 q = p * 2. - 1.; float s = t + phase;
  float m = soft(e.x, .16) * soft(e.y, .12); vec2 d = vec2(0); float light = 1.;
  if (kind == 0) {
    // Drawn on twos, twelve pictures a second, like a cartoon.
    float k = floor(s * 12.) / 12., up = 1. - p.y;
    d.x = (noise(vec2(p.x * 3.5, p.y * 4. + k * 2.6)) - .5) * .034 * up + (noise(vec2(p.x * 8., p.y * 9. + k * 4.2)) - .5) * .012 * up;
    d.y = (noise(vec2(p.x * 4. + 7., k * 2.1)) - .42) * .055 * up * up;
    d *= amount; light = 1. + (noise(vec2(k * 3., 2.)) - .5) * .22;
  } else if (kind == 1) {
    m = 1. - smoothstep(.55, 1., length(q));
    d.y = (sin(s * 1.5) * .5 + .5) * .01 * (1. - p.y);
    d *= amount * 2.;
  } else if (kind == 2) {
    d.x = (sin(s * .9 + p.y * 1.6) + .4 * sin(s * 1.7)) * .01 * p.y * amount;
    m = soft(e.x, .16) * soft(p.y, .1) * soft(1. - p.y, .08);
  } else if (kind == 3) {
    // Every few seconds the skin above the eye comes down over it.
    float c = mod(s, 4.6), shut = smoothstep(0., .06, c) * (1. - smoothstep(.13, .22, c));
    m = (1. - smoothstep(.8, 1., length(q))) * step(.5, shut);
    d.y = -.01 * amount;
  } else if (kind == 4) {
    vec3 c = texture2D(art, uv).rgb; float warm = smoothstep(.12, .5, c.r - c.b) * smoothstep(.3, .7, c.r);
    light = 1. + warm * amount * .5 * (noise(vec2(uv.x * 60., uv.y * 90. - s * .7) + s * .35) - .35);
  } else {
    d.x = sin(uv.x * 90. + s * 1.7) * .004 * amount * 2.; d.y = sin(uv.x * 70. - s * 1.3) * .004 * amount * 2.;
  }
  vec4 c = texture2D(art, uv + d * m);
  gl_FragColor = vec4(c.rgb * light, 1.) * m * c.a;
}`

const calm = matchMedia('(prefers-reduced-motion: reduce)')

/** Brings a room to life. Without WebGL, or if less motion is wanted, the painting simply stays still. */
export class Alive {
  readonly canvas = h('canvas', { class: 'alive', 'aria-hidden': 'true' })
  private gl = this.canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false })
  private at: Record<string, WebGLUniformLocation | null> = {}
  private parts: Part[] = []
  private frame = 0
  private last = 0
  private hands?: [SVGLineElement, SVGLineElement, SVGLineElement]

  /** @param asleep tells whether the room is covered, so that nothing has to move. */
  constructor(private asleep: () => boolean) {
    this.setUp()
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.parts = [] })
    calm.addEventListener('change', () => this.wake())
  }

  private setUp(): void {
    const gl = this.gl
    if (!gl) return
    const program = gl.createProgram()
    for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const s = gl.createShader(type)
      if (!s) return
      gl.shaderSource(s, code)
      gl.compileShader(s)
      gl.attachShader(program, s)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(program)); this.gl = null; return }
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    for (const n of ['box', 't', 'amount', 'phase', 'kind']) this.at[n] = gl.getUniformLocation(program, n)
  }

  /** Everything that moves in a room, to be laid over its painting. */
  room(id: SceneId, painting: HTMLImageElement): (HTMLElement | SVGSVGElement)[] {
    this.parts = []
    const gl = this.gl
    if (gl && !gl.isContextLost()) {
      void painting.decode().then(() => {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, painting)
        this.parts = LIFE[id]
        this.resize()
        this.wake()
      }, () => undefined)
    }
    const f = FLYING[id]
    const small = (kind: string, list: Mote[] = [], each = 1) => list.flatMap(([x, y], n) => Array.from({ length: each }, (_, k) =>
      h('i', { class: kind, style: `left:${x}%;top:${y}%;--n:${n + k * .37};--k:${k / each}` })))
    const clock = f.clock && this.clock(...f.clock)
    this.wake()
    return [this.canvas, ...small('smoke', f.smoke, 11), ...small('spark', f.spark), ...small('dust', f.dust, 5), ...small('gleam', f.gleam), ...(clock ? [clock] : [])]
  }

  resize(): void {
    const w = Math.min(2720, Math.round(this.canvas.clientWidth * Math.min(devicePixelRatio, 2)))
    if (!w || this.canvas.width === w) return
    this.canvas.width = w
    this.canvas.height = Math.round((w * 9) / 16)
    this.gl?.viewport(0, 0, this.canvas.width, this.canvas.height)
  }

  /** The clock on the mantelpiece shows the real time. */
  private clock(x: number, y: number, r: number): SVGSVGElement {
    const ns = 'http://www.w3.org/2000/svg'
    const make = <K extends keyof SVGElementTagNameMap>(tag: K, a: Record<string, string | number>): SVGElementTagNameMap[K] => {
      const el = document.createElementNS(ns, tag)
      for (const [k, v] of Object.entries(a)) el.setAttribute(k, String(v))
      return el
    }
    const svg = make('svg', { viewBox: '-50 -50 100 100', class: 'clock', 'aria-hidden': 'true', style: `left:${x}%;top:${y}%;width:${r * 2}%` })
    // Covers the painted hands, not the painted figures around them.
    svg.append(make('circle', { r: 35, fill: '#e6dfcd' }))
    const hand = (end: number, width: number) => { const l = make('line', { y1: 5, y2: -end, 'stroke-width': width }); svg.append(l); return l }
    this.hands = [hand(20, 6), hand(32, 4.4), hand(33, 1.6)]
    svg.append(make('circle', { r: 4.5, fill: '#3a3128' }))
    this.tick()
    return svg
  }

  private tick(): void {
    if (!this.hands) return
    const d = new Date(), s = d.getSeconds(), min = d.getMinutes() + s / 60
    const turns = [((d.getHours() % 12) + min / 60) * 30, min * 6, s * 6]
    this.hands.forEach((l, n) => { l.setAttribute('transform', `rotate(${turns[n]})`) })
  }

  private wake(): void {
    cancelAnimationFrame(this.frame)
    if (calm.matches) { this.gl?.clear(this.gl.COLOR_BUFFER_BIT); return }
    this.frame = requestAnimationFrame((now) => this.draw(now))
  }

  private draw(now: number): void {
    this.frame = requestAnimationFrame((n) => this.draw(n))
    // Thirty pictures a second are plenty and spare the battery.
    if (now - this.last < 30 || this.asleep()) return
    this.last = now
    this.tick()
    const gl = this.gl
    if (!gl || !this.parts.length) return
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform1f(this.at.t, (now / 1000) % 3600)
    for (const { kind, box, amount, phase = 0 } of this.parts) {
      gl.uniform4f(this.at.box, box[0] / 100, box[1] / 100, box[2] / 100, box[3] / 100)
      gl.uniform1f(this.at.amount, amount)
      gl.uniform1f(this.at.phase, phase)
      gl.uniform1i(this.at.kind, kind)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
  }
}
