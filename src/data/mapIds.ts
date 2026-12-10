/** The game's map id (UiMap) of each of the app's zones, except the cities. ForeverDB's data uses it too. */
export const MAP_IDS: Record<number, string> = {
  1411: 'durotar', 1412: 'mulgore', 1413: 'barrens', 1416: 'alterac', 1417: 'arathi', 1418: 'badlands',
  1419: 'blasted-lands', 1420: 'tirisfal', 1421: 'silverpine', 1422: 'western-plaguelands',
  1423: 'eastern-plaguelands', 1424: 'hillsbrad', 1425: 'hinterlands', 1426: 'dun-morogh', 1427: 'searing-gorge',
  1428: 'burning-steppes', 1429: 'elwynn', 1430: 'deadwind-pass', 1431: 'duskwood', 1432: 'loch-modan',
  1433: 'redridge', 1434: 'stv', 1435: 'swamp-of-sorrows', 1436: 'westfall', 1437: 'wetlands', 1438: 'teldrassil',
  1439: 'darkshore', 1440: 'ashenvale', 1441: 'thousand-needles', 1442: 'stonetalon', 1443: 'desolace',
  1444: 'feralas', 1445: 'dustwallow', 1446: 'tanaris', 1447: 'azshara', 1448: 'felwood', 1449: 'ungoro',
  1450: 'moonglade', 1451: 'silithus', 1452: 'winterspring', 2482: 'mount-hyjal', 2521: 'zephras',
  2548: 'riverglades', 2652: 'shendralas',
}

/** The same for the cities. */
export const CITY_MAP_IDS: Record<number, string> = {
  1453: 'stormwind', 1454: 'orgrimmar', 1455: 'ironforge', 1456: 'thunder-bluff', 1457: 'darnassus', 1458: 'undercity',
}
