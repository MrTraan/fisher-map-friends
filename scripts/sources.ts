// Downloads the data that others publish: ForeverDB.net's addon files and pfQuest's database.

import { createHash } from 'node:crypto'

const FOREVERDB = 'https://foreverdb.net/'
const PFQUEST = 'https://raw.githubusercontent.com/shagu/pfQuest/104f35678ca39ab1fb78b655f815cc7016f5e0c8/db/'

async function get(url: string): Promise<string> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return res.text()
}

/** A file of pfQuest's database. */
export const pfQuestFile = (name: string) => get(PFQUEST + name)

/** The names in one of pfQuest's files, by id. */
export async function pfQuestNames(name: string): Promise<Map<number, string>> {
  const names = (await pfQuestFile(name)).matchAll(/^ {2}\[(\d+)\] = "(.*)",?$/gm)
  return new Map([...names].map((m) => [Number(m[1]), m[2].replace(/\\(.)/g, '$1')]))
}

/** ForeverDB's files. */
export async function openForeverDB() {
  const manifest: { data: { version: string; files: { path: string; url: string; sha256: string }[] } } = JSON.parse(
    await get(`${FOREVERDB}downloads/addon-manifest.json`),
  )
  async function file(name: string) {
    const found = manifest.data.files.find((f) => f.path === `Data/${name}.lua`)
    if (!found) throw new Error(`ForeverDB no longer lists Data/${name}.lua`)
    const text = await get(FOREVERDB + found.url)
    if (createHash('sha256').update(text).digest('hex') !== found.sha256) throw new Error(`${found.url}: checksum does not match`)
    return text
  }
  const gather = await file('Gather')
  const build = /^-- Data: ForeverDB\.net .*build ([\d.]*\d)/.exec(gather)?.[1]
  if (!build) throw new Error('Gather.lua does not start with the line expected of it')
  return {
    file,
    /** What can be gathered, and where. */
    gather,
    build,
    version: manifest.data.version,
    /** The credit that what is made from its files must keep. */
    header: `//
// Data: ForeverDB.net (https://foreverdb.net), build ${build}. Reuse requires this credit: see NOTICE.txt (GPL-3.0 section 7(b)).
// Data version ${manifest.data.version}.`,
  }
}

export interface GatherPlaces {
  /** The game's map id. */
  map: number
  /** What is there, by ForeverDB's own id. */
  kind: string
  /** Places known from Classic, and places seen in WoW Forever: four characters a place. */
  classic: string
  seen: string
}

/** The lines of Gather.lua that say where things are. */
export function gatherPlaces(gather: string): GatherPlaces[] {
  const out: GatherPlaces[] = []
  let map = 0
  for (const line of gather.split('\n')) {
    let m = /^ {4}\[(\d+)\] = \{/.exec(line) // [1411] = { fish = 25, k = {
    if (m) map = Number(m[1])
    // [47] = { c = "<Classic places>", f = "<places seen>", ... }
    m = /^ {6}\[(\d+)\] = \{ c = "([^"]*)", f = "([^"]*)"/.exec(line)
    if (m) out.push({ map, kind: m[1], classic: m[2], seen: m[3] })
  }
  return out
}
