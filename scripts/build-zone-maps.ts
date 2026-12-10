// Builds public/maps/zones/<language>/<zone id>.webp: the game's own map of each zone, fully
// revealed. The place names are part of the images, so there is a set for each language.
//
//   node scripts/build-zone-maps.ts
//
// The game draws a zone's map from 12 tiles, which show it unexplored, and lays a picture over
// each part you have explored. This lays all of them. The tables that say which images go
// where, and the images, are downloaded from Blizzard's public game-data servers.

import { mkdirSync, statSync } from 'node:fs'
import sharp from 'sharp'
import { enUS, frFR, openGameData } from './game-data.ts'
import { MAP_IDS } from '../src/data/mapIds.ts'

// File ids of the tables.
const UI_MAP_X_MAP_ART = 1957217
const UI_MAP_ART_TILE = 1957210
const WORLD_MAP_OVERLAY = 1134579
const WORLD_MAP_OVERLAY_TILE = 1957212

const WIDTH = 1002, HEIGHT = 668 // of a zone's map
const TILE = 256
const QUALITY = 55
const LANGUAGES = { en: enUS, fr: frFR }
const FOLDER = 'public/maps/zones'

interface Picture {
  width: number
  height: number
  /** Red, green, blue, alpha of each pixel. */
  data: Uint8Array
}

/** Decodes a BLP2 texture: DXT1, DXT3 or DXT5 compressed, 256 colours, or uncompressed. */
function decodeBlp(buf: Buffer): Picture {
  if (buf.toString('latin1', 0, 4) !== 'BLP2') throw new Error('not a BLP2 texture')
  const encoding = buf[8], alphaDepth = buf[9], alphaEncoding = buf[10]
  const width = buf.readUInt32LE(12), height = buf.readUInt32LE(16)
  const at = buf.readUInt32LE(20)
  const data = new Uint8Array(width * height * 4)

  if (encoding === 3 || encoding === 1) {
    const palette = 148
    const alphas = at + width * height
    for (let i = 0; i < width * height; i++) {
      const from = encoding === 3 ? at + i * 4 : palette + buf[at + i] * 4
      data[i * 4] = buf[from + 2]
      data[i * 4 + 1] = buf[from + 1]
      data[i * 4 + 2] = buf[from]
      data[i * 4 + 3] =
        alphaDepth === 0 ? 255
        : encoding === 3 ? buf[from + 3]
        : alphaDepth === 8 ? buf[alphas + i]
        : alphaDepth === 4 ? ((buf[alphas + (i >> 1)] >> (4 * (i & 1))) & 15) * 17
        : ((buf[alphas + (i >> 3)] >> (i & 7)) & 1) * 255
    }
    return { width, height, data }
  }
  if (encoding !== 2) throw new Error(`unsupported BLP encoding ${encoding}`)

  const dxt1 = alphaDepth <= 1, dxt5 = alphaEncoding === 7
  const rgb = (v: number) => [((v >> 11) & 31) * 255 / 31, ((v >> 5) & 63) * 255 / 63, (v & 31) * 255 / 31]
  const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t)
  let s = at
  for (let by = 0; by < height; by += 4)
    for (let bx = 0; bx < width; bx += 4) {
      // The alpha of the block's 16 pixels.
      const alpha = new Array<number>(16).fill(255)
      if (!dxt1) {
        if (dxt5) {
          const a0 = buf[s], a1 = buf[s + 1]
          const steps = a0 > a1 ? 7 : 5
          const levels = [a0, a1]
          for (let k = 1; k < steps; k++) levels.push(a0 + ((a1 - a0) * k) / steps)
          if (steps === 5) levels.push(0, 255)
          const bits = buf.readUIntLE(s + 2, 6) // 48 bits: 3 a pixel
          for (let k = 0; k < 16; k++) alpha[k] = levels[Math.floor(bits / 8 ** k) % 8]
        } else for (let k = 0; k < 16; k++) alpha[k] = ((buf[s + (k >> 1)] >> (4 * (k & 1))) & 15) * 17
        s += 8
      }
      const v0 = buf.readUInt16LE(s), v1 = buf.readUInt16LE(s + 2)
      const c0 = rgb(v0), c1 = rgb(v1)
      // Four colours per block: the two stored ones and two blends (or, in DXT1, one blend and "clear").
      const three = dxt1 && v0 <= v1
      const colours = three ? [c0, c1, mix(c0, c1, 1 / 2), [0, 0, 0]] : [c0, c1, mix(c0, c1, 1 / 3), mix(c0, c1, 2 / 3)]
      const picks = buf.readUInt32LE(s + 4)
      s += 8
      for (let k = 0; k < 16; k++) {
        const x = bx + (k & 3), y = by + (k >> 2)
        if (x >= width || y >= height) continue
        const pick = (picks >>> (2 * k)) & 3
        const to = (y * width + x) * 4
        for (let c = 0; c < 3; c++) data[to + c] = Math.round(colours[pick][c])
        data[to + 3] = three && pick === 3 && alphaDepth === 1 ? 0 : alpha[k]
      }
    }
  return { width, height, data }
}

/** Draws the top left `w` x `h` pixels of a picture over another, at x, y. */
function draw(onto: Picture, pic: Picture, x: number, y: number, w: number, h: number) {
  for (let j = 0; j < Math.min(h, pic.height, onto.height - y); j++)
    for (let i = 0; i < Math.min(w, pic.width, onto.width - x); i++) {
      if (x + i < 0 || y + j < 0) continue
      const from = (j * pic.width + i) * 4, to = ((y + j) * onto.width + x + i) * 4
      const a = pic.data[from + 3] / 255
      for (let c = 0; c < 3; c++) onto.data[to + c] = Math.round(pic.data[from + c] * a + onto.data[to + c] * (1 - a))
      onto.data[to + 3] = 255
    }
}

interface Tile { RowIndex: number; ColIndex: number; LayerIndex: number; FileDataID: number }
interface ArtTile extends Tile { UiMapArtID: number }
interface OverlayTile extends Tile { WorldMapOverlayID: number }
interface Overlay {
  ID: number
  UiMapArtID: number
  TextureWidth: number
  TextureHeight: number
  OffsetX: number
  OffsetY: number
  PlayerConditionID: number
}

const game = await openGameData()
console.log(`game build ${game.build}`)
const rows = async <T>(fileDataID: number) => [...(await game.table(fileDataID)).values()] as unknown as T[]
const mapArts = await rows<{ UiMapID: number; UiMapArtID: number; PhaseID: number }>(UI_MAP_X_MAP_ART)
const artTiles = await rows<ArtTile>(UI_MAP_ART_TILE)
const overlays = await rows<Overlay>(WORLD_MAP_OVERLAY)
const overlayTiles = await rows<OverlayTile>(WORLD_MAP_OVERLAY_TILE)

for (const lang of Object.keys(LANGUAGES)) mkdirSync(`${FOLDER}/${lang}`, { recursive: true })
let total = 0

async function build(mapId: string, zoneId: string, lang: keyof typeof LANGUAGES) {
  const art = mapArts.find((m) => m.UiMapID === Number(mapId) && m.PhaseID === 0)
  if (!art) throw new Error(`no map image for ${zoneId}`)
  const map: Picture = { width: WIDTH, height: HEIGHT, data: new Uint8Array(WIDTH * HEIGHT * 4) }
  const layer = async (tiles: Tile[], x: number, y: number, width: number, height: number) => {
    for (const tile of tiles) {
      const left = tile.ColIndex * TILE, top = tile.RowIndex * TILE
      const pic = decodeBlp(await game.file(tile.FileDataID, LANGUAGES[lang]))
      draw(map, pic, x + left, y + top, width - left, height - top)
    }
  }

  await layer(artTiles.filter((t) => t.UiMapArtID === art.UiMapArtID && t.LayerIndex === 0), 0, 0, WIDTH, HEIGHT)
  let conditional = 0
  for (const o of overlays.filter((o) => o.UiMapArtID === art.UiMapArtID)) {
    if (o.PlayerConditionID !== 0) {
      conditional++
      continue
    }
    await layer(overlayTiles.filter((t) => t.WorldMapOverlayID === o.ID), o.OffsetX, o.OffsetY, o.TextureWidth, o.TextureHeight)
  }

  const file = `${FOLDER}/${lang}/${zoneId}.webp`
  await sharp(map.data, { raw: { width: WIDTH, height: HEIGHT, channels: 4 } }).removeAlpha().webp({ quality: QUALITY }).toFile(file)
  total += statSync(file).size
  if (conditional > 0) console.log(`  ${zoneId}: left out ${conditional} parts that only show under some condition`)
}

for (const [mapId, zoneId] of Object.entries(MAP_IDS)) {
  await build(mapId, zoneId, 'en')
  await build(mapId, zoneId, 'fr')
}
console.log(`wrote ${Object.keys(MAP_IDS).length} maps in ${Object.keys(LANGUAGES).length} languages, ${(total / 1e6).toFixed(1)} MB`)
