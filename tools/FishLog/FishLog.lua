-- Fish Log
--
-- Records every fishing catch: what came up, the zone and spot, your fishing skill and the
-- server time. It only reads game information; it changes nothing in the game.
--
-- The log is written when you log out or type /reload, to
--   WTF\Account\<account>\SavedVariables\FishLog.lua
--
-- /fishlog          totals for this session and overall
-- /fishlog zone     what you have caught in the current zone
--
-- WoW Forever runs a modern client: older functions such as GetSpellInfo and
-- GetSkillLineInfo are gone, and some unit information can come back as a protected
-- "secret" value that throws when read. Every game call below is guarded so a missing
-- or protected one only leaves that detail out of the log.

FishLogDB = FishLogDB or {}

local FISHING_SKILL_LINE = 356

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

SLASH_FISHLOG1 = "/fishlog"
SlashCmdList.FISHLOG = function(arg)
  arg = (arg or ""):lower():match("^%s*(.-)%s*$")
  if arg == "zone" then
    local zone = GetRealZoneText()
    local counts, catches = {}, 0
    for _, e in ipairs(entries()) do
      if e.kind == "catch" and e.zone == zone then
        catches = catches + 1
        for _, item in ipairs(e.items or {}) do
          local name = item.name or ("item " .. tostring(item.id))
          counts[name] = (counts[name] or 0) + 1
        end
      end
    end
    say(("%d catches in %s."):format(catches, zone or "this zone"))
    local names = {}
    for name in pairs(counts) do names[#names + 1] = name end
    table.sort(names, function(a, b) return counts[a] > counts[b] end)
    for _, name in ipairs(names) do
      print(("  %s: %d (%d%%)"):format(name, counts[name], math.floor(100 * counts[name] / catches + 0.5)))
    end
    return
  end
  local total, session = 0, 0
  for _, e in ipairs(entries()) do
    if e.kind == "catch" then
      total = total + 1
      if (e.time or 0) >= sessionStart then session = session + 1 end
    end
  end
  say(("%d catches (%d this session)."):format(total, session))
  print("  /fishlog zone lists your catches in this zone. /reload saves the log to disk.")
end

--- Fishing skill rank and bonus (lures, gear); nil when the client does not say.
local function fishingSkill()
  -- Professions list: name, icon, rank, max rank, abilities, offset, skill line, bonus.
  local profs = { try(GetProfessions) }
  for i = 1, 6 do
    if profs[i] then
      local _, _, rank, _, _, _, skillLine, bonus = try(GetProfessionInfo, profs[i])
      if readable(skillLine) == FISHING_SKILL_LINE then return readable(rank), readable(bonus) end
    end
  end
  local info = C_SkillInfo and try(C_SkillInfo.GetSkillLineInfoByID, FISHING_SKILL_LINE)
  if type(info) == "table" and readable(info.rank) then
    return readable(info.rank), readable(info.modifier or info.skillModifier or info.rankModifier)
  end
end

--- A catch entry with time, place and skill filled in.
local function newCatch(items)
  local e = { kind = "catch", items = items, time = time(), zone = try(GetRealZoneText), subzone = try(GetSubZoneText) }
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
  e.skill, e.skillBonus = fishingSkill()
  return e
end

local recorded = false -- one entry per loot window, even if the loot events fire twice

local function onLoot()
  if recorded or not try(IsFishingLoot) then return end
  local items = {}
  for slot = 1, (try(GetNumLootItems) or 0) do
    local link = readable(try(GetLootSlotLink, slot))
    if type(link) == "string" then
      local _, name, count = try(GetLootSlotInfo, slot)
      items[#items + 1] = { id = tonumber(link:match("item:(%d+)")), name = readable(name), count = readable(count) }
    end
  end
  if #items == 0 then return end -- slots not filled in yet; the next loot event will have them
  recorded = true
  FishLogDB.version = 3
  FishLogDB.build = FishLogDB.build or select(4, try(GetBuildInfo))
  FishLogDB.entries = FishLogDB.entries or {}
  table.insert(FishLogDB.entries, newCatch(items))
end

local warned = false
local frame = CreateFrame("Frame")
for _, event in ipairs({ "LOOT_READY", "LOOT_OPENED", "LOOT_CLOSED", "PLAYER_LOGIN" }) do
  pcall(frame.RegisterEvent, frame, event) -- LOOT_READY is missing from some clients
end
frame:SetScript("OnEvent", function(_, event)
  if event == "LOOT_READY" or event == "LOOT_OPENED" then
    local ok, err = pcall(onLoot)
    if not ok and not warned then
      warned = true
      say("something went wrong, this catch may be missing from the log: " .. tostring(err))
    end
  elseif event == "LOOT_CLOSED" then
    recorded = false
  elseif event == "PLAYER_LOGIN" then
    say(("%d catches recorded so far. Type /fishlog for a summary."):format(#entries()))
  end
end)
