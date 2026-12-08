// Traces each zone's outline from its glow image and writes src/data/zoneShapes.ts.
//
//   node scripts/trace-glows.ts
//
// The glow images (public/maps/glow/<zone id>.png, made by scripts/build-glows.ts) are the
// game's own zone highlights, so their outlines match the zones drawn on the map. The
// outline is where the glow crosses EDGE, found with marching squares and smoothed by
// interpolating between pixels. Small specks are dropped and straight runs simplified.
// Neighbouring glows overlap a little; where they do, the stronger glow keeps the ground,
// so outlines meet instead of crossing.

import { readFileSync, writeFileSync } from 'node:fs'
import zlib from 'node:zlib'
import { ZONE_GLOWS } from '../src/data/zoneGlows.ts'
import { ZONES } from '../src/data/zones.ts'

const EDGE = 0.5 // glow strength (0 to 1) at the zone's edge
const MIN_AREA = 12 // loops smaller than this, in glow pixels, are specks and dropped
const TIE = 0.02 // where two glows are equally strong, both stay just outside
const TOLERANCE = 0.25 // how far, in glow pixels, a simplified outline may stray

/** Reads the alpha channel of a PNG written by build-glows.ts (RGBA, 8 bits, no filters). */
function readAlpha(file: string) {
  const buf = readFileSync(file)
  const width = buf.readUInt32BE(16), height = buf.readUInt32BE(20)
  if (buf[24] !== 8 || buf[25] !== 6) throw new Error(`${file}: expected an 8-bit RGBA PNG`)
  const idat: Buffer[] = []
  for (let at = 8; at < buf.length; ) {
    const len = buf.readUInt32BE(at)
    if (buf.toString('latin1', at + 4, at + 8) === 'IDAT') idat.push(buf.subarray(at + 8, at + 8 + len))
    at += len + 12
  }
  const raw = zlib.inflateSync(Buffer.concat(idat))
  const stride = width * 4 + 1
  const alpha = new Float32Array(width * height)
  for (let y = 0; y < height; y++) {
    if (raw[y * stride] !== 0) throw new Error(`${file}: row ${y} uses a PNG filter`)
    for (let x = 0; x < width; x++) alpha[y * width + x] = raw[y * stride + 1 + x * 4 + 3] / 255
  }
  return { width, height, alpha }
}

type Pt = [number, number]

/** Closed outlines where the image crosses `edge`, in pixel-centre coordinates. */
function contours(width: number, height: number, alpha: Float32Array, edge: number): Pt[][] {
  // Pad by one pixel of nothing so every outline closes.
  const v = (x: number, y: number) => (x < 0 || y < 0 || x >= width || y >= height ? 0 : alpha[y * width + x])
  // Each crossing point lies on a grid edge between two pixel centres; it is keyed by that edge.
  const points = new Map<string, Pt>()
  const links = new Map<string, string[]>()
  const crossing = (key: string, x0: number, y0: number, x1: number, y1: number): string => {
    if (!points.has(key)) {
      const a = v(x0, y0), b = v(x1, y1)
      const t = (edge - a) / (b - a)
      points.set(key, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t])
    }
    return key
  }
  const link = (a: string, b: string) => {
    links.set(a, [...(links.get(a) ?? []), b])
    links.set(b, [...(links.get(b) ?? []), a])
  }
  for (let y = -1; y < height; y++)
    for (let x = -1; x < width; x++) {
      const tl = v(x, y) >= edge, tr = v(x + 1, y) >= edge, br = v(x + 1, y + 1) >= edge, bl = v(x, y + 1) >= edge
      const top = () => crossing(`h${x},${y}`, x, y, x + 1, y)
      const bottom = () => crossing(`h${x},${y + 1}`, x, y + 1, x + 1, y + 1)
      const left = () => crossing(`v${x},${y}`, x, y, x, y + 1)
      const right = () => crossing(`v${x + 1},${y}`, x + 1, y, x + 1, y + 1)
      const sides: string[] = []
      if (tl !== tr) sides.push(top())
      if (tr !== br) sides.push(right())
      if (bl !== br) sides.push(bottom())
      if (tl !== bl) sides.push(left())
      if (sides.length === 2) link(sides[0], sides[1])
      else if (sides.length === 4) {
        // A saddle: two opposite corners are inside. The cell's middle decides whether they join.
        const middle = (v(x, y) + v(x + 1, y) + v(x + 1, y + 1) + v(x, y + 1)) / 4 >= edge
        const [t, r, b, l] = sides
        if (middle === tl) {
          link(t, r)
          link(b, l)
        } else {
          link(t, l)
          link(b, r)
        }
      }
    }
  const loops: Pt[][] = []
  const seen = new Set<string>()
  for (const start of links.keys()) {
    if (seen.has(start)) continue
    const loop: Pt[] = []
    let prev = '', at = start
    while (!seen.has(at)) {
      seen.add(at)
      loop.push(points.get(at)!)
      const next = links.get(at)!.find((n) => n !== prev && !seen.has(n))
      if (!next) break
      prev = at
      at = next
    }
    loops.push(loop)
  }
  return loops
}

const area = (loop: Pt[]) =>
  Math.abs(loop.reduce((s, [x, y], i) => {
    const [nx, ny] = loop[(i + 1) % loop.length]
    return s + x * ny - nx * y
  }, 0)) / 2

/** Douglas-Peucker simplification of an open run of points. */
function simplify(pts: Pt[], tolerance: number): Pt[] {
  if (pts.length < 3) return pts
  const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1]
  const len = Math.hypot(bx - ax, by - ay) || 1
  let far = 0, at = 0
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / len
    if (d > far) [far, at] = [d, i]
  }
  if (far <= tolerance) return [pts[0], pts[pts.length - 1]]
  return [...simplify(pts.slice(0, at + 1), tolerance).slice(0, -1), ...simplify(pts.slice(at), tolerance)]
}

/** Simplifies a closed loop by splitting it at its two most distant points. */
function simplifyLoop(loop: Pt[], tolerance: number): Pt[] {
  let far = 0, at = 0
  for (let i = 1; i < loop.length; i++) {
    const d = Math.hypot(loop[i][0] - loop[0][0], loop[i][1] - loop[0][1])
    if (d > far) [far, at] = [d, i]
  }
  const a = simplify(loop.slice(0, at + 1), tolerance)
  const b = simplify([...loop.slice(at), loop[0]], tolerance)
  return [...a.slice(0, -1), ...b.slice(0, -1)]
}

interface Glow {
  id: string
  continent: string
  box: [number, number, number, number]
  width: number
  height: number
  alpha: Float32Array
}

const glows: Glow[] = Object.entries(ZONE_GLOWS).map(([id, box]) => {
  const continent = ZONES.find((z) => z.id === id)?.continent
  if (!continent) throw new Error(`${id} is not a zone in the app`)
  return { id, continent, box, ...readAlpha(`public/maps/glow/${id}.png`) }
})

/** A glow's strength at a point of its continent map, blending the four nearest pixels. */
function strengthAt(g: Glow, mx: number, my: number) {
  const [gx, gy, gw, gh] = g.box
  const fx = ((mx - gx) / gw) * g.width - 0.5, fy = ((my - gy) / gh) * g.height - 0.5
  const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0
  const v = (x: number, y: number) => (x < 0 || y < 0 || x >= g.width || y >= g.height ? 0 : g.alpha[y * g.width + x])
  return (
    (v(x0, y0) * (1 - tx) + v(x0 + 1, y0) * tx) * (1 - ty) + (v(x0, y0 + 1) * (1 - tx) + v(x0 + 1, y0 + 1) * tx) * ty
  )
}

const rows: string[] = []
for (const g of glows) {
  const { id: zoneId, width, height } = g
  const [gx, gy, gw, gh] = g.box
  // The image is stretched over its box, so pixel centre (x, y) sits at (x + 0.5) / width of it.
  const sx = gw / width, sy = gh / height
  // Where a neighbour glows more strongly, push this glow below the edge. The outline then
  // runs where the two are equally strong; where both are at full strength, neither keeps it.
  const neighbours = glows.filter((o) => o !== g && o.continent === g.continent)
  const alpha = g.alpha.map((own, i) => {
    if (own < EDGE) return own
    const mx = gx + ((i % width) + 0.5) * sx, my = gy + (Math.floor(i / width) + 0.5) * sy
    const other = Math.max(0, ...neighbours.map((o) => strengthAt(o, mx, my)))
    return Math.min(own, own - other + EDGE - TIE)
  })
  const loops = contours(width, height, alpha, EDGE)
    .filter((loop) => loop.length >= 3 && area(loop) >= MIN_AREA)
    .map((loop) => simplifyLoop(loop, TOLERANCE))
  if (loops.length === 0) {
    console.log(`  ${zoneId}: no outline found`)
    continue
  }
  const n = (v: number) => String(Math.round(v * 10) / 10)
  const d = loops
    .map((loop) => 'M' + loop.map(([x, y]) => `${n(gx + (x + 0.5) * sx)},${n(gy + (y + 0.5) * sy)}`).join('L') + 'Z')
    .join('')
  rows.push(`  ${JSON.stringify(zoneId)}: ${JSON.stringify(d)},`)
  console.log(`  ${zoneId}: ${loops.length} loop(s), ${loops.reduce((s, l) => s + l.length, 0)} points`)
}

writeFileSync(
  'src/data/zoneShapes.ts',
  `// Generated by scripts/trace-glows.ts from the glow images. Do not edit by hand.\n` +
    `// SVG path of each zone's outline, in pixels of its continent image.\n\n` +
    `export const ZONE_SHAPES: Record<string, string> = {\n${rows.join('\n')}\n}\n`,
)
console.log(`wrote ${rows.length} zone outlines to src/data/zoneShapes.ts`)
