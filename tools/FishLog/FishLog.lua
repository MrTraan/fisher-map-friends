-- Fish Log
--
-- Records every fishing catch: what came up, the zone and spot, the character, your fishing
-- skill and the server time. Also every beast you skin, vein you mine and herb you pick: what
-- it was (and a beast's level), what it gave, the same details, and whether your skill went up.
-- It only reads game information; it changes nothing in the game.
--
-- The log is written when you log out or type /reload, to
--   WTF\Account\<account>\SavedVariables\FishLog.lua
-- It is shared by every character on the account; each entry says which character made it.
-- Entries are of four kinds: "catch" (fishing), "skin" (skinning), "mine" (mining) and "herb"
-- (herbalism). A vein can be mined more than once; each time is an entry.
--
-- A button on the minimap edge (drag it to move it) opens a window with what you caught,
-- skinned, mined or picked per zone; click a zone to see what it was. /fishlog opens it too;
-- /fishlog zone prints what you caught in the current zone; /fishlog last prints the
-- latest entry, to check that logging works.
--
-- WoW Forever runs a modern client: older functions such as GetSpellInfo and
-- GetSkillLineInfo are gone, and some unit information can come back as a protected
-- "secret" value that throws when read. Every game call below is guarded so a missing
-- or protected one only leaves that detail out of the log.

FishLogDB = FishLogDB or {}

local FISHING_SKILL_LINE = 356
local ICON = "Interface\\Icons\\Trade_Fishing"
local NOT_RECORDED = "Not recorded" -- entries logged before characters were recorded

local function say(text) print("|cff66ccffFish Log:|r " .. text) end

-- A value the addon may read: nil for a protected (secret) one.
local function readable(v)
  if v ~= nil and issecretvalue and issecretvalue(v) then return nil end
  return v
end

-- Calls fn safely; returns its results, or nothing if it is missing or fails.
local function passResults(ok, ...)
  if ok then return ... end
end
local function try(fn, ...)
  if type(fn) ~= "function" then return end
  return passResults(pcall(fn, ...))
end

local function round(v, places)
  v = readable(v)
  if type(v) ~= "number" then return nil end
  local m = 10 ^ places
  return math.floor(v * m + 0.5) / m
end

local function entries() return FishLogDB.entries or {} end

local sessionStart = time()

--- The character an entry belongs to, as shown in the window ("Ana Smith").
local function characterOf(e) return e.character or NOT_RECORDED end

--- Sorted keys from a key -> count table, most first, then by the name each key shows.
local function byCount(counts, nameOf)
  local keys = {}
  for key in pairs(counts) do keys[#keys + 1] = key end
  table.sort(keys, function(a, b)
    if counts[a] ~= counts[b] then return counts[a] > counts[b] end
    return tostring(nameOf(a)) < tostring(nameOf(b))
  end)
  return keys
end

---------------------------------------------------------------------------
-- Zones and items by their game IDs
--
-- Catches store names in the game's language at the time, so a log kept across a language
-- change holds both "Stranglethorn Vale" and "Vallée de Strangleronce". The window groups by
-- map ID and item ID instead, and asks the game for the names in the current language.
---------------------------------------------------------------------------

local ZONE_MAP_TYPE = (Enum and Enum.UIMapType and Enum.UIMapType.Zone) or 3

local function mapInfo(mapID)
  local info = C_Map and try(C_Map.GetMapInfo, mapID)
  if type(info) == "table" then return info end
end

local zoneOfMap = {}
--- The zone map a map belongs to: a cave or a town with its own map counts as its zone.
local function zoneMapOf(mapID)
  if zoneOfMap[mapID] == nil then
    local id, info = mapID, mapInfo(mapID)
    while info and (readable(info.mapType) or 0) > ZONE_MAP_TYPE do
      local parent = mapInfo(readable(info.parentMapID) or 0)
      if not parent or (readable(parent.mapType) or 0) < ZONE_MAP_TYPE then break end
      id, info = info.parentMapID, parent
    end
    zoneOfMap[mapID] = id
  end
  return zoneOfMap[mapID]
end

--- What a catch is grouped by: its zone's map ID, or the zone name for a catch without one.
local function zoneKey(e)
  local mapID = readable(e.mapID)
  if type(mapID) == "number" then return zoneMapOf(mapID) end
  return e.zone or "Unknown"
end

--- A zone's name in the current language; `stored` is a name from the log, used when the
--- game has none.
local function zoneName(key, stored)
  if type(key) == "number" then
    local info = mapInfo(key)
    local name = info and readable(info.name)
    if type(name) == "string" and name ~= "" then return name end
    return stored or ("Map " .. key)
  end
  return key
end

local itemNamesPending = false -- the window refreshes when the game has loaded item names

--- An item's name in the current language; `stored` is the name from the log, shown while
--- the game loads the item (its name then replaces it).
local function itemName(id, stored)
  if type(id) ~= "number" then return stored or "Unknown item" end
  local name = (C_Item and try(C_Item.GetItemNameByID, id)) or try(GetItemInfo, id)
  name = readable(name)
  if type(name) == "string" and name ~= "" then return name end
  if C_Item and C_Item.RequestLoadItemDataByID then
    try(C_Item.RequestLoadItemDataByID, id)
    itemNamesPending = true
  end
  return stored or ("Item " .. id)
end

--- How many catches had each item, by item ID; also a name from the log for each.
local function countItems(catches)
  local counts, stored = {}, {}
  for _, e in ipairs(catches) do
    for _, item in ipairs(e.items or {}) do
      local key = item.id or item.name or "?"
      counts[key] = (counts[key] or 0) + 1
      stored[key] = item.name or stored[key]
    end
  end
  return counts, function(key) return itemName(key, stored[key]) end
end

--- How many times each creature was skinned, by creature ID; also a label for each, its
--- name (in the game's language at the time) and levels.
local function countCreatures(skins)
  local counts, names, low, high = {}, {}, {}, {}
  for _, e in ipairs(skins) do
    local key = e.npcID or e.creature or "?"
    counts[key] = (counts[key] or 0) + 1
    names[key] = e.creature or names[key]
    if e.level then
      low[key] = math.min(e.level, low[key] or e.level)
      high[key] = math.max(e.level, high[key] or e.level)
    end
  end
  return counts, function(key)
    local name = names[key] or (key == "?" and "Unknown creature") or ("Creature " .. key)
    if not low[key] then return name end
    return ("%s (%s)"):format(name, low[key] == high[key] and low[key] or (low[key] .. "-" .. high[key]))
  end
end

--- How many times each ore vein was mined, by object ID; also its name, in the game's language at the time.
local function countNodes(mined)
  local counts, names = {}, {}
  for _, e in ipairs(mined) do
    local key = e.objectID or e.object or "?"
    counts[key] = (counts[key] or 0) + 1
    names[key] = e.object or names[key]
  end
  return counts, function(key) return names[key] or (key == "?" and "Unknown vein") or ("Vein " .. key) end
end

--- All entries of a kind ("catch", "skin"...), or one character's (nil means every character).
local function entriesOf(kind, character)
  local list = {}
  for _, e in ipairs(entries()) do
    if e.kind == kind and (character == nil or characterOf(e) == character) then list[#list + 1] = e end
  end
  return list
end

local function countThisSession(list)
  local n = 0
  for _, e in ipairs(list) do
    if (e.time or 0) >= sessionStart then n = n + 1 end
  end
  return n
end

---------------------------------------------------------------------------
-- What every entry records
---------------------------------------------------------------------------

local function nonEmpty(v)
  v = readable(v)
  if type(v) == "string" and v ~= "" then return v end
end

--- The server's ruleset from the game's rules: "PvP", "RP", "RPPvP", "HC" or "PvE"
--- (worked out the same way as Auctionator's GetRegionalRulesetName); nil if unknown.
local function rulesetName()
  local rules, rule = C_GameRules, Enum and Enum.GameRule
  if not (rules and rules.IsGameRuleActive and rule) then return nil end
  local function active(r) return r ~= nil and readable(try(rules.IsGameRuleActive, r)) == true end
  local pvp, rp = active(rule.PvPRuleset), active(rule.RPRuleset)
  if pvp and rp then return "RPPvP" end
  if pvp then return "PvP" end
  if rp then return "RP" end
  if active(rule.HardcoreRuleset) then return "HC" end
  return "PvE"
end

local REGIONS = { "US", "KR", "EU", "TW", "CN" } -- GetCurrentRegion() numbers

--- The realm, e.g. "EU PvP". WoW Forever's "meta" servers share character names across a
--- region and ruleset, and there GetRealmName() is empty: the region ("EU") and the
--- ruleset ("PvP") name the server instead, as Auctionator files auction data there.
--- Ordinary realms keep their own name.
local function realmName()
  if try(RegionalUniqueNamesEnabled) then
    local ruleset = rulesetName()
    if ruleset then
      local region = nonEmpty(try(GetCurrentRegionName)) or REGIONS[readable(try(GetCurrentRegion))]
      return region and (region .. " " .. ruleset) or ruleset
    end
  end
  return nonEmpty(try(GetRealmName))
end

--- The player's full name ("Ana Smith": Forever characters carry a surname, which the game
--- gives either inside the name or as a second part) and realm.
local function playerName()
  local name, second = try(UnitName, "player")
  name, second = readable(name), readable(second)
  if type(name) ~= "string" or name == "" then return nil end
  if not name:find(" ", 1, true) and type(second) == "string" and second ~= "" then
    name = name .. " " .. second
  end
  return name, realmName()
end

--- Rank and bonus (lures, gear) of a skill; nil when the client does not say.
local function skillRank(wanted)
  -- Professions list: name, icon, rank, max rank, abilities, offset, skill line, bonus.
  local profs = { try(GetProfessions) }
  for i = 1, 6 do
    if profs[i] then
      local _, _, rank, _, _, _, skillLine, bonus = try(GetProfessionInfo, profs[i])
      if readable(skillLine) == wanted then return readable(rank), readable(bonus) end
    end
  end
  local info = C_SkillInfo and try(C_SkillInfo.GetSkillLineInfoByID, wanted)
  if type(info) == "table" and readable(info.rank) then
    return readable(info.rank), readable(info.modifier or info.skillModifier or info.rankModifier)
  end
end

--- An entry with time, place and character filled in.
local function newEntry(kind, items)
  local e = { kind = kind, items = items, time = time(), zone = try(GetRealZoneText), subzone = try(GetSubZoneText) }
  e.character, e.realm = playerName()
  local mapID = readable(try(C_Map.GetBestMapForUnit, "player"))
  if mapID then
    e.mapID = mapID
    local pos = try(C_Map.GetPlayerMapPosition, mapID, "player")
    if pos then
      local x, y = try(pos.GetXY, pos)
      e.x, e.y = round(x, 4), round(y, 4)
    end
  end
  local hour, minute = try(GetGameTime)
  if hour then e.serverTime = ("%02d:%02d"):format(hour, minute) end
  return e
end

--- The items in the open loot window, and the GUID of what they come from.
local function readLoot()
  local items, source = {}, nil
  for slot = 1, (try(GetNumLootItems) or 0) do
    local link = readable(try(GetLootSlotLink, slot))
    if type(link) == "string" then
      local _, name, count = try(GetLootSlotInfo, slot)
      items[#items + 1] = { id = tonumber(link:match("item:(%d+)")), name = readable(name), count = readable(count) }
      source = source or nonEmpty((try(GetLootSourceInfo, slot)))
    end
  end
  return items, source
end

---------------------------------------------------------------------------
-- Creatures you come across
--
-- The loot window says which corpse it belongs to by its GUID, which holds the creature's
-- ID but not its level. So the level of every creature you target, point at or see a
-- nameplate of is kept until it might be skinned.
---------------------------------------------------------------------------

local UNITS = { "target", "softinteract", "mouseover", "softenemy" }
local MAX_SEEN = 500
local seen, seenBefore, seenCount = {}, {}, 0 -- by GUID; when seen is full it replaces seenBefore

--- The ID in a GUID of some sort ("<sort>-0-<server>-<instance>-<zone>-<ID>-<spawn>"), or nil
--- if it is of another.
local function idOf(what, guid)
  return guid and tonumber(guid:match("^" .. what .. "%-%d+%-%d+%-%d+%-%d+%-(%d+)%-"))
end
local function npcIDOf(guid) return idOf("Creature", guid) end

--- Keeps a creature's name and level; returns its GUID, or nil if the unit is not a creature.
local function noteUnit(unit)
  local guid = nonEmpty((try(UnitGUID, unit)))
  if not npcIDOf(guid) then return nil end
  local c = seen[guid] or seenBefore[guid] or {}
  if not seen[guid] then
    if seenCount >= MAX_SEEN then seen, seenBefore, seenCount = {}, seen, 0 end
    seen[guid] = c
    seenCount = seenCount + 1
  end
  local level = readable((try(UnitLevel, unit)))
  if type(level) == "number" and level > 0 then c.level = level end -- -1: too high to tell
  c.name = nonEmpty((try(UnitName, unit))) or c.name
  c.rank = nonEmpty((try(UnitClassification, unit))) or c.rank
  return guid
end

--- Notes the units at hand; returns the GUID of the first dead one.
local function noteUnits()
  local corpse
  for _, unit in ipairs(UNITS) do
    local guid = noteUnit(unit)
    if guid and not corpse and readable(try(UnitIsDead, unit)) == true then corpse = guid end
  end
  return corpse
end

---------------------------------------------------------------------------
-- Gathering casts: a loot window that opens right after one holds what was gathered
---------------------------------------------------------------------------

local CAST_LASTS = 8 -- seconds from the cast to its loot window, at most
local SKILL_UP_WAIT = 5 -- seconds for a skill point to arrive after the loot window
-- By kind of entry: its skill, and its spells.
local GATHERING = {
  skin = { skillLine = 393, spells = { 8613, 8617, 8618, 10768, 1240952, 1240963, 1240974, 1240987 } },
  mine = { skillLine = 186, spells = { 2575, 2576, 3564, 10248, 1235230, 1240951, 1240962, 1240973, 1240986 } },
  herb = { skillLine = 182, spells = { 2366, 2368, 3570, 11993, 1235236, 1240949, 1240960, 1240971, 1240984 } },
}
local kindOfSpell = {}
for kind, g in pairs(GATHERING) do
  for _, spellID in ipairs(g.spells) do kindOfSpell[spellID] = kind end
end

local cast -- the gathering cast under way: { kind, id, started, at, skill, skillBonus, corpse, name }
local lastGain, lastGainAt -- the latest gathering entry, whose skill point may still be on its way

local function spellName(spellID) return C_Spell and nonEmpty((try(C_Spell.GetSpellName, spellID))) end

--- The kind of gathering a spell is, or nil.
local function gatheringKind(spellID)
  spellID = readable(spellID)
  if type(spellID) ~= "number" then return nil end
  if kindOfSpell[spellID] then return kindOfSpell[spellID] end
  -- Any other rank has the same name, whatever the game's language.
  local name = spellName(spellID)
  if not name then return nil end
  for kind, g in pairs(GATHERING) do
    if name == spellName(g.spells[1]) then return kind end
  end
end

--- Sets skillUp on the latest gathering entry: how many points it gave.
local function checkSkillUp()
  if not lastGain or not lastGain.skill then return end
  if GetTime() - lastGainAt > SKILL_UP_WAIT then
    lastGain = nil
    return
  end
  local rank = skillRank(GATHERING[lastGain.kind].skillLine)
  if rank then lastGain.skillUp = math.max(0, rank - lastGain.skill) end
end

local function castFresh() return cast ~= nil and GetTime() - cast.at <= CAST_LASTS end

--- A cast was sent (it knows its target's name) or has started.
local function gatheringCast(castID, spellID, started, name)
  local kind = gatheringKind(spellID)
  if not kind then return end
  local same = castFresh() and cast.kind == kind
  if not started and same and cast.started then return end -- pressed again while casting
  checkSkillUp()
  lastGain = nil
  if started and same and not cast.started then name = cast.name end
  cast = { kind = kind, id = readable(castID), started = started, at = GetTime(), corpse = noteUnits(), name = nonEmpty(name) }
  cast.skill, cast.skillBonus = skillRank(GATHERING[kind].skillLine)
end

local function gatheringCastFailed(castID)
  if cast and readable(castID) == cast.id then cast = nil end
end

--- A skin entry for the loot window that the cast opened.
local function newSkin(items, guid)
  local e = newEntry("skin", items)
  local c = seen[guid] or seenBefore[guid] or {}
  e.npcID = npcIDOf(guid)
  e.creature = c.name or cast.name
  e.level = c.level
  if c.rank ~= "normal" then e.rank = c.rank end -- "elite", "rare"...
  return e
end

--- The same for an ore vein or herb.
local function newNode(kind, items, guid)
  local e = newEntry(kind, items)
  e.objectID = idOf("GameObject", guid)
  e.object = cast.name
  return e
end

---------------------------------------------------------------------------
-- Recording loot
---------------------------------------------------------------------------

local recorded = false -- one entry per loot window, even if the loot events fire twice

--- Records the open loot window if it is from fishing or gathering; true when it was.
local function recordLoot()
  if recorded then return false end
  local fishing = try(IsFishingLoot)
  if not fishing and not castFresh() then return false end
  local items, source = readLoot()
  if #items == 0 then return false end -- slots not filled in yet; the next loot event will have them

  local entry
  if fishing then
    entry = newEntry("catch", items)
    entry.skill, entry.skillBonus = skillRank(FISHING_SKILL_LINE)
  else
    local kind = cast.kind
    -- Anything else is a chest, a bag, or a corpse looted in the meantime.
    if source and not idOf(kind == "skin" and "Creature" or "GameObject", source) then return false end
    if kind == "skin" then
      noteUnits()
      local unit = source and nonEmpty((try(UnitTokenFromGUID, source)))
      if unit then noteUnit(unit) end
      entry = newSkin(items, source or cast.corpse or "")
    else
      entry = newNode(kind, items, source)
    end
    -- The skill before this: it can go up before the loot window opens.
    entry.skill, entry.skillBonus = cast.skill, cast.skillBonus
    cast, lastGain, lastGainAt = nil, entry, GetTime()
    checkSkillUp()
    if C_Timer then try(C_Timer.After, 2, checkSkillUp) end
  end

  recorded = true
  FishLogDB.version = 6
  FishLogDB.build = FishLogDB.build or select(4, try(GetBuildInfo))
  FishLogDB.entries = FishLogDB.entries or {}
  table.insert(FishLogDB.entries, entry)
  return true
end

---------------------------------------------------------------------------
-- Window: entries of one kind per zone, and what they were in one zone
---------------------------------------------------------------------------

local WIDTH, HEIGHT, ROW_HEIGHT = 300, 380, 18
local LIST_WIDTH = WIDTH - 14 - 32 -- inside the scroll area, left of its scroll bar

local window
local KINDS = { "catch", "skin", "mine", "herb" } -- in the order the window's button goes through them
-- The window's words for each kind of entry.
local WORDS = {
  catch = {
    name = "Fishing", label = "Catches:", heading = "Catches per zone", column = "Catches", first = "Item",
    total = "%d catches", summary = "%d catches, %d this session. Click a zone for what you caught there.",
    none = "No catches yet.", noneHere = "No catches here for this character.", count = countItems,
  },
  skin = {
    name = "Skinning", label = "Beasts skinned:", heading = "Beasts skinned per zone", column = "Skinned", first = "Creature (level)",
    total = "%d beasts skinned", summary = "%d beasts skinned, %d this session. Click a zone for which ones.",
    none = "No beasts skinned yet.", noneHere = "None skinned here by this character.", count = countCreatures,
  },
  mine = {
    name = "Mining", label = "Times mined:", heading = "Ore mined per zone", column = "Mined", first = "Vein",
    total = "Mined %d times", summary = "Mined %d times, %d this session. Click a zone for which veins.",
    none = "No ore mined yet.", noneHere = "None mined here by this character.", count = countNodes,
  },
  herb = {
    name = "Herbalism", label = "Herbs picked:", heading = "Herbs picked per zone", column = "Picked", first = "Item",
    total = "%d herbs picked", summary = "%d herbs picked, %d this session. Click a zone for which ones.",
    none = "No herbs picked yet.", noneHere = "None picked here by this character.", count = countItems,
  },
}
-- nil character: every character; nil zone: the zone list. zone is a zoneKey.
local view = { kind = "catch", character = nil, zone = nil, zoneName = nil }

--- Characters that have entries, for the picker: every character first, then by name.
local function characterChoices()
  local found, names = {}, {}
  for _, e in ipairs(entries()) do
    local name = characterOf(e)
    if WORDS[e.kind] and not found[name] then
      found[name] = true
      names[#names + 1] = name
    end
  end
  table.sort(names, function(a, b)
    if (a == NOT_RECORDED) ~= (b == NOT_RECORDED) then return b == NOT_RECORDED end
    return a < b
  end)
  table.insert(names, 1, false) -- false stands for every character
  return names
end

local refreshWindow

--- One line of the list: a name on the left, a count and a share on the right.
local function getRow(i)
  local rows = window.rows
  if rows[i] then return rows[i] end
  local row = CreateFrame("Button", nil, window.content)
  row:SetSize(LIST_WIDTH, ROW_HEIGHT)
  row:SetPoint("TOPLEFT", 0, -(i - 1) * ROW_HEIGHT)
  row.share = row:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  row.share:SetPoint("RIGHT", -2, 0)
  row.share:SetWidth(40)
  row.share:SetJustifyH("RIGHT")
  row.count = row:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  row.count:SetPoint("RIGHT", row.share, "LEFT", -6, 0)
  row.count:SetWidth(48)
  row.count:SetJustifyH("RIGHT")
  row.name = row:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  row.name:SetPoint("LEFT", 2, 0)
  row.name:SetPoint("RIGHT", row.count, "LEFT", -6, 0)
  row.name:SetJustifyH("LEFT")
  row.name:SetWordWrap(false)
  local highlight = row:CreateTexture(nil, "HIGHLIGHT")
  highlight:SetAllPoints()
  highlight:SetColorTexture(1, 1, 1, 0.08)
  row:SetScript("OnClick", function(self)
    if self.zone then
      view.zone, view.zoneName = self.zone, self.name:GetText()
      refreshWindow()
    end
  end)
  rows[i] = row
  return row
end

--- Fills the list with lines of { name, count, total, zone? }; a line with a zone opens it on click.
local function showLines(lines)
  for i, line in ipairs(lines) do
    local row = getRow(i)
    row.name:SetText(line.name)
    row.count:SetText(line.count and tostring(line.count) or "")
    row.share:SetText(line.count and line.total > 0 and ("%d%%"):format(math.floor(100 * line.count / line.total + 0.5)) or "")
    row.zone = line.zone
    row:EnableMouse(line.zone ~= nil) -- only zone lines are clickable (and light up on hover)
    row:Show()
  end
  for i = #lines + 1, #window.rows do window.rows[i]:Hide() end
  window.content:SetHeight(math.max(1, #lines * ROW_HEIGHT))
end

function refreshWindow()
  if not window or not window:IsShown() then return end
  local f = window
  f.characterButton:SetText("Character: " .. (view.character or "All characters"))
  local words = WORDS[view.kind]
  local list = entriesOf(view.kind, view.character)
  f.kindButton:SetText(words.name)
  f.countHeader:SetText(words.column)

  if view.zone then
    -- What came up in one zone: each item or creature, in how many entries, and its share of them.
    local here = {}
    for _, e in ipairs(list) do
      if zoneKey(e) == view.zone then here[#here + 1] = e end
    end
    local counts, nameOf = words.count(here)
    f.heading:SetText(zoneName(view.zone, view.zoneName))
    f.summary:SetText(words.total:format(#here))
    f.firstColumn:SetText(words.first)
    f.backButton:Show()
    local lines = {}
    for _, key in ipairs(byCount(counts, nameOf)) do
      lines[#lines + 1] = { name = nameOf(key), count = counts[key], total = #here }
    end
    if #lines == 0 then lines[1] = { name = words.noneHere } end
    showLines(lines)
    return
  end

  -- Every zone with its number of entries and share of all of them.
  local counts, stored = {}, {}
  for _, e in ipairs(list) do
    local key = zoneKey(e)
    counts[key] = (counts[key] or 0) + 1
    stored[key] = e.zone or stored[key]
  end
  local function nameOf(key) return zoneName(key, stored[key]) end
  f.heading:SetText(words.heading)
  f.summary:SetText(words.summary:format(#list, countThisSession(list)))
  f.firstColumn:SetText("Zone")
  f.backButton:Hide()
  local lines = {}
  for _, key in ipairs(byCount(counts, nameOf)) do
    lines[#lines + 1] = { name = nameOf(key), count = counts[key], total = #list, zone = key }
  end
  if #lines == 0 then lines[1] = { name = words.none } end
  showLines(lines)
end

--- Shows a line of text while the mouse is over a button.
local function addTip(button, text)
  button:SetScript("OnEnter", function(self)
    GameTooltip:SetOwner(self, "ANCHOR_TOP")
    GameTooltip:AddLine(text, 1, 1, 1, true)
    GameTooltip:Show()
  end)
  button:SetScript("OnLeave", function() GameTooltip:Hide() end)
end

local function createWindow()
  local f = CreateFrame("Frame", "FishLogFrame", UIParent, "BackdropTemplate")
  f:SetSize(WIDTH, HEIGHT)
  f:SetPoint("CENTER")
  f:SetFrameStrata("DIALOG")
  f:SetClampedToScreen(true)
  f:SetMovable(true)
  f:EnableMouse(true)
  f:RegisterForDrag("LeftButton")
  f:SetScript("OnDragStart", f.StartMoving)
  f:SetScript("OnDragStop", f.StopMovingOrSizing)
  f:SetBackdrop({
    bgFile = "Interface\\Tooltips\\UI-Tooltip-Background",
    edgeFile = "Interface\\Tooltips\\UI-Tooltip-Border",
    tile = true, tileSize = 16, edgeSize = 16,
    insets = { left = 4, right = 4, top = 4, bottom = 4 },
  })
  f:SetBackdropColor(0.05, 0.07, 0.10, 0.95)
  f.rows = {}

  local icon = f:CreateTexture(nil, "ARTWORK")
  icon:SetSize(20, 20)
  icon:SetPoint("TOPLEFT", 14, -12)
  icon:SetTexture(ICON)
  local title = f:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  title:SetPoint("LEFT", icon, "RIGHT", 6, 0)
  title:SetText("Fish Log")
  local close = CreateFrame("Button", nil, f, "UIPanelCloseButton")
  close:SetPoint("TOPRIGHT", -2, -2)

  -- Which kind of entry to show: click for the next one, right-click for the previous.
  local kindButton = CreateFrame("Button", nil, f, "UIPanelButtonTemplate")
  kindButton:SetSize(110, 22)
  kindButton:SetPoint("TOPRIGHT", -36, -11)
  kindButton:RegisterForClicks("LeftButtonUp", "RightButtonUp")
  kindButton:SetScript("OnClick", function(_, button)
    local current = 1
    for i, kind in ipairs(KINDS) do
      if kind == view.kind then current = i end
    end
    view.kind = KINDS[(current - 1 + (button == "RightButton" and -1 or 1)) % #KINDS + 1]
    view.zone = nil
    refreshWindow()
  end)
  addTip(kindButton, "Click for the next profession, right-click for the previous.")
  f.kindButton = kindButton

  -- Which character's entries to show: click for the next one, right-click for the previous.
  local characterButton = CreateFrame("Button", nil, f, "UIPanelButtonTemplate")
  characterButton:SetSize(WIDTH - 28, 22)
  characterButton:SetPoint("TOPLEFT", 14, -40)
  characterButton:RegisterForClicks("LeftButtonUp", "RightButtonUp")
  characterButton:SetScript("OnClick", function(_, button)
    local choices = characterChoices()
    local current = 1
    for i, name in ipairs(choices) do
      if name == (view.character or false) then current = i end
    end
    local step = button == "RightButton" and -1 or 1
    view.character = choices[(current - 1 + step) % #choices + 1] or nil
    refreshWindow()
  end)
  addTip(characterButton, "Click for the next character, right-click for the previous.")
  f.characterButton = characterButton

  f.heading = f:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  f.heading:SetPoint("TOPLEFT", 14, -72)
  f.heading:SetPoint("TOPRIGHT", -80, -72)
  f.heading:SetJustifyH("LEFT")
  f.heading:SetWordWrap(false)
  local back = CreateFrame("Button", nil, f, "UIPanelButtonTemplate")
  back:SetSize(64, 20)
  back:SetPoint("TOPRIGHT", -14, -69)
  back:SetText("Back")
  back:SetScript("OnClick", function()
    view.zone = nil
    refreshWindow()
  end)
  f.backButton = back

  f.summary = f:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  f.summary:SetPoint("TOPLEFT", 14, -92)
  f.summary:SetPoint("TOPRIGHT", -14, -92)
  f.summary:SetJustifyH("LEFT")

  f.firstColumn = f:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  f.firstColumn:SetPoint("TOPLEFT", 16, -122)
  local shareHeader = f:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  shareHeader:SetPoint("TOPRIGHT", -34, -122)
  shareHeader:SetText("Share")
  local countHeader = f:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  countHeader:SetPoint("TOPRIGHT", shareHeader, "TOPLEFT", -10, 0)
  f.countHeader = countHeader

  -- The list scrolls when there are more lines than fit.
  local scroll = CreateFrame("ScrollFrame", nil, f, "UIPanelScrollFrameTemplate")
  scroll:SetPoint("TOPLEFT", 14, -138)
  scroll:SetPoint("BOTTOMRIGHT", -32, 14)
  local content = CreateFrame("Frame", nil, scroll)
  content:SetSize(LIST_WIDTH, 1)
  scroll:SetScrollChild(content)
  f.content = content

  f:SetScript("OnShow", refreshWindow)
  tinsert(UISpecialFrames, "FishLogFrame") -- Escape closes it
  f:Hide()
  return f
end

local function toggleWindow()
  window = window or createWindow()
  window:SetShown(not window:IsShown())
end

---------------------------------------------------------------------------
-- Minimap button (the same approach as other addons' buttons: no libraries)
---------------------------------------------------------------------------

local DEFAULT_ANGLE = 2.6 -- radians around the minimap; upper left

local function placeMinimapButton(btn)
  local angle = FishLogDB.minimapAngle or DEFAULT_ANGLE
  btn:ClearAllPoints()
  btn:SetPoint("CENTER", Minimap, "CENTER", math.cos(angle) * 104, math.sin(angle) * 104)
end

local function createMinimapButton()
  local btn = CreateFrame("Button", "FishLogMinimapButton", Minimap)
  btn:SetSize(33, 33)
  btn:SetFrameStrata("MEDIUM")
  btn:SetFrameLevel(8)
  btn:RegisterForClicks("LeftButtonUp")
  btn:RegisterForDrag("LeftButton")

  local icon = btn:CreateTexture(nil, "ARTWORK")
  icon:SetSize(20, 20)
  icon:SetPoint("TOPLEFT", 7, -6)
  icon:SetTexture(ICON)
  local border = btn:CreateTexture(nil, "OVERLAY")
  border:SetSize(54, 54)
  border:SetPoint("TOPLEFT")
  border:SetTexture("Interface\\Minimap\\MiniMap-TrackingBorder")
  local highlight = btn:CreateTexture(nil, "HIGHLIGHT")
  highlight:SetSize(20, 20)
  highlight:SetPoint("TOPLEFT", 7, -6)
  highlight:SetColorTexture(1, 1, 1, 0.2)

  -- Dragging moves the button around the minimap edge.
  btn:SetScript("OnDragStart", function()
    btn:SetScript("OnUpdate", function()
      local mx, my = Minimap:GetCenter()
      local cx, cy = GetCursorPosition()
      local scale = Minimap:GetEffectiveScale()
      FishLogDB.minimapAngle = math.atan2(cy / scale - my, cx / scale - mx)
      placeMinimapButton(btn)
    end)
  end)
  btn:SetScript("OnDragStop", function() btn:SetScript("OnUpdate", nil) end)
  btn:SetScript("OnClick", toggleWindow)

  btn:SetScript("OnEnter", function(self)
    local me = playerName()
    local function line(label, kind)
      local mine = entriesOf(kind, me)
      GameTooltip:AddDoubleLine(label, ("%d (%d this session)"):format(#mine, countThisSession(mine)), 1, 0.82, 0, 1, 1, 1)
    end
    GameTooltip:SetOwner(self, "ANCHOR_LEFT")
    GameTooltip:AddLine("Fish Log")
    for _, kind in ipairs(KINDS) do line(WORDS[kind].label, kind) end
    GameTooltip:AddLine("Click to see them per zone. Drag to move.", 0.6, 0.6, 0.6)
    GameTooltip:Show()
  end)
  btn:SetScript("OnLeave", function() GameTooltip:Hide() end)

  placeMinimapButton(btn)
end

---------------------------------------------------------------------------
-- Events and the /fishlog command
---------------------------------------------------------------------------

local warned = false
local frame = CreateFrame("Frame")
local EVENTS = {
  "LOOT_READY", "LOOT_OPENED", "LOOT_CLOSED", "PLAYER_LOGIN", "GET_ITEM_INFO_RECEIVED",
  "SKILL_LINES_CHANGED", "CHAT_MSG_SKILL",
  "PLAYER_TARGET_CHANGED", "PLAYER_SOFT_INTERACT_CHANGED", "PLAYER_SOFT_ENEMY_CHANGED", "UPDATE_MOUSEOVER_UNIT",
  "NAME_PLATE_UNIT_ADDED",
}
local PLAYER_EVENTS = {
  "UNIT_SPELLCAST_SENT", "UNIT_SPELLCAST_START", "UNIT_SPELLCAST_SUCCEEDED",
  "UNIT_SPELLCAST_FAILED", "UNIT_SPELLCAST_FAILED_QUIET", "UNIT_SPELLCAST_INTERRUPTED",
}
for _, event in ipairs(EVENTS) do
  pcall(frame.RegisterEvent, frame, event) -- some are missing from some clients
end
for _, event in ipairs(PLAYER_EVENTS) do
  pcall(frame.RegisterUnitEvent, frame, event, "player")
end

local UNIT_OF_EVENT = {
  PLAYER_TARGET_CHANGED = "target", PLAYER_SOFT_INTERACT_CHANGED = "softinteract",
  PLAYER_SOFT_ENEMY_CHANGED = "softenemy", UPDATE_MOUSEOVER_UNIT = "mouseover",
}

--- The events that only matter to gathering.
local function gatheringEvent(event, ...)
  if UNIT_OF_EVENT[event] then
    noteUnit(UNIT_OF_EVENT[event])
  elseif event == "NAME_PLATE_UNIT_ADDED" then
    noteUnit((...))
  elseif event == "SKILL_LINES_CHANGED" or event == "CHAT_MSG_SKILL" then
    checkSkillUp()
  elseif event == "UNIT_SPELLCAST_SENT" then
    local _, targetName, castID, spellID = ...
    gatheringCast(castID, spellID, false, targetName)
  elseif event == "UNIT_SPELLCAST_START" then
    local _, castID, spellID = ...
    gatheringCast(castID, spellID, true)
  elseif event == "UNIT_SPELLCAST_SUCCEEDED" then
    local _, _, spellID = ...
    if cast and gatheringKind(spellID) == cast.kind then cast.at = GetTime() end
  elseif event:find("^UNIT_SPELLCAST_") then -- failed or interrupted
    local _, castID = ...
    gatheringCastFailed(castID)
  end
end

--- Says what went wrong, once.
local function report(err)
  if warned then return end
  warned = true
  say("something went wrong, the log may be missing an entry: " .. tostring(err))
end

frame:SetScript("OnEvent", function(_, event, ...)
  if event == "GET_ITEM_INFO_RECEIVED" then
    -- An item name the window asked for has loaded; show it in place of the stored one.
    if itemNamesPending then
      itemNamesPending = false
      refreshWindow()
    end
  elseif event == "LOOT_READY" or event == "LOOT_OPENED" then
    local ok, result = pcall(recordLoot)
    if ok and result then
      refreshWindow()
    elseif not ok then
      report(result)
    end
  elseif event == "LOOT_CLOSED" then
    recorded = false
  elseif event == "PLAYER_LOGIN" then
    -- Saved settings (the button's position) are loaded by now.
    local ok, err = pcall(createMinimapButton)
    if not ok then say("could not add the minimap button: " .. tostring(err)) end
    say(("%d catches, %d beasts skinned, %d times mined and %d herbs picked so far. Click the minimap button or type /fishlog.")
      :format(#entriesOf("catch"), #entriesOf("skin"), #entriesOf("mine"), #entriesOf("herb")))
  else
    local ok, err = pcall(gatheringEvent, event, ...)
    if not ok then report(err) end
  end
end)

--- Prints the latest entry.
local function sayLast()
  local e = entries()[#entries()]
  if not e then
    say("nothing recorded yet.")
    return
  end
  local items = {}
  for _, item in ipairs(e.items or {}) do
    items[#items + 1] = ("%s x%s"):format(itemName(item.id, item.name), item.count or 1)
  end
  local what = table.concat(items, ", ")
  if e.kind == "skin" then
    what = ("%s (ID %s), level %s, skinned for %s"):format(e.creature or "unknown creature", e.npcID or "?", e.level or "?", what)
  elseif e.kind == "mine" or e.kind == "herb" then
    what = ("%s (ID %s) for %s"):format(e.object or "unknown object", e.objectID or "?", what)
  end
  local skillUp = e.skillUp and e.skillUp > 0 and (" (+%d)"):format(e.skillUp) or ""
  say(("%s; %s at %s, %s; skill %s%s"):format(what, zoneName(zoneKey(e), e.zone), e.x and e.x * 100 or "?",
    e.y and e.y * 100 or "?", e.skill or "?", skillUp))
end

SLASH_FISHLOG1 = "/fishlog"
SlashCmdList.FISHLOG = function(arg)
  arg = (arg or ""):lower():match("^%s*(.-)%s*$")
  if arg == "last" then
    sayLast()
    return
  end
  if arg ~= "zone" then
    toggleWindow()
    return
  end
  local zone = try(GetRealZoneText)
  local mapID = readable(try(C_Map.GetBestMapForUnit, "player"))
  local key = type(mapID) == "number" and zoneMapOf(mapID) or zone
  local here = {}
  for _, e in ipairs(entriesOf("catch")) do
    if zoneKey(e) == key then here[#here + 1] = e end
  end
  local counts, nameOf = countItems(here)
  say(("%d catches in %s."):format(#here, zoneName(key, zone) or "this zone"))
  for _, item in ipairs(byCount(counts, nameOf)) do
    print(("  %s: %d (%d%%)"):format(nameOf(item), counts[item], math.floor(100 * counts[item] / #here + 0.5)))
  end
end
