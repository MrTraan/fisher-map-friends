// Reads WoW Forever's game data from Blizzard's public game-data servers.

import { CASCClient, DBDParser, WDCReader } from '@rhyster/wow-casc-dbc'

const REGION = 'eu'
const PRODUCT = 'wowf' // World of Warcraft Forever

export const { enUS, frFR } = CASCClient.LocaleFlags

export async function openGameData() {
  const version = await CASCClient.getProductVersion(REGION, PRODUCT)
  if (!version) throw new Error(`no ${PRODUCT} build found for region ${REGION}`)
  const client = new CASCClient(REGION, PRODUCT, version, CASCClient.LogLevel.warn)
  await client.init()
  await client.loadRemoteTACTKeys()

  return {
    build: version.VersionsName,

    /** Every row of a game table in one language, by row id. */
    async table(fileDataID: number, locale = enUS) {
      const key = client.getContentKeysByFileDataID(fileDataID)?.find((k) => k.localeFlags & locale)
      if (!key) throw new Error(`table ${fileDataID} has no data for locale ${locale}`)
      const { buffer, blocks } = await client.getFileByContentKey(key.cKey, true)
      const parser = await DBDParser.parse(new WDCReader(buffer, blocks))
      return new Map(parser.getAllIDs().map((id) => [id, parser.getRowData(id)!]))
    },

    /** The contents of a game file, in one language if it differs between them. */
    async file(fileDataID: number, locale = enUS): Promise<Buffer> {
      const key = client.getContentKeysByFileDataID(fileDataID)?.find((k) => k.localeFlags & locale)
      if (!key) throw new Error(`file ${fileDataID} not found in the game data for locale ${locale}`)
      return (await client.getFileByContentKey(key.cKey)).buffer
    },
  }
}
