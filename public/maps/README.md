# Map artwork

The continent and zone maps are the WoW Forever world maps, copyrighted to Blizzard Entertainment.
If a continent image is missing, the app shows a schematic map instead.

| File | Source |
|---|---|
| `kalimdor.jpg` | https://warcraft.wiki.gg/wiki/File:WorldMap-Kalimdor_c60.jpg |
| `eastern-kingdoms.jpg` | https://warcraft.wiki.gg/wiki/File:WorldMap-EasternKingdoms_c60.jpg |
| `zones/<language>/*.webp` | The game's own files, with `scripts/build-zone-maps.ts` |

All images are 1002 x 668 pixels. Zone marker positions in `src/data/mapArt.ts` assume that size.
