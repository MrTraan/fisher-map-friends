-- Fish Log
--
-- Records every fishing catch: what came up, the zone and spot, the character, your fishing
-- skill and the server time. It only reads game information; it changes nothing in the game.
--
-- The log is written when you log out or type /reload, to
--   WTF\Account\<account>\SavedVariables\FishLog.lua
-- It is shared by every character on the account; each catch says which character made it.
--
-- A button on the minimap edge (drag it to move it) opens a window with your catches per
-- zone; click a zone to see what you caught there. /fishlog opens it too; /fishlog zone
-- prints what you caught in the current zone.
--
-- WoW Forever runs a modern client: older functions such as GetSpellInfo and
-- GetSkillLineInfo are gone, and some unit information can come back as a protected
-- "secret" value that throws when read. Every game call below is guarded so a missing
-- or protected one only leaves that detail out of the log.

FishLogDB = FishLogDB or {}

local FISHING_SKILL_LINE = 356
local ICON = "Interface\\Icons\\Trade_Fishing"
local NOT_RECORDED = "Not recorded" -- catches logged before characters were recorded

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

--- The character a catch belongs to, as shown in the window ("Ana Smith").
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

--- All catches, or one character's ("nil" means every character).
local function catchesFor(character)
  local list = {}
  for _, e in ipairs(entries()) do
    if e.kind == "catch" and (character == nil or characterOf(e) == character) then list[#list + 1] = e end
  end
  return list
end

local function countThisSession(catches)
  local n = 0
  for _, e in ipairs(catches) do
    if (e.time or 0) >= sessionStart then n = n + 1 end
  end
  return n
end

---------------------------------------------------------------------------
-- Recording catches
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

--- A catch entry with time, place, character and skill filled in.
local function newCatch(items)
  local e = { kind = "catch", items = items, time = time(), zone = try(GetRealZoneText), subzone = try(GetSubZoneText) }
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
  e.skill, e.skillBonus = fishingSkill()
  return e
end

local recorded = false -- one entry per loot window, even if the loot events fire twice

--- Records the open loot window if it is fishing loot; true when a catch was added.
local function recordLoot()
  if recorded or not try(IsFishingLoot) then return false end
  local items = {}
  for slot = 1, (try(GetNumLootItems) or 0) do
    local link = readable(try(GetLootSlotLink, slot))
    if type(link) == "string" then
      local _, name, count = try(GetLootSlotInfo, slot)
      items[#items + 1] = { id = tonumber(link:match("item:(%d+)")), name = readable(name), count = readable(count) }
    end
  end
  if #items == 0 then return false end -- slots not filled in yet; the next loot event will have them
  recorded = true
  FishLogDB.version = 4
  FishLogDB.build = FishLogDB.build or select(4, try(GetBuildInfo))
  FishLogDB.entries = FishLogDB.entries or {}
  table.insert(FishLogDB.entries, newCatch(items))
  return true
end

---------------------------------------------------------------------------
-- Window: catches per zone, and what was caught in one zone
---------------------------------------------------------------------------

local WIDTH, HEIGHT, ROW_HEIGHT = 300, 380, 18
local LIST_WIDTH = WIDTH - 14 - 32 -- inside the scroll area, left of its scroll bar

local window
-- nil character: every character; nil zone: the zone list. zone is a zoneKey.
local view = { character = nil, zone = nil, zoneName = nil }

--- Characters that have catches, for the picker: every character first, then by name.
local function characterChoices()
  local seen, names = {}, {}
  for _, e in ipairs(entries()) do
    local name = characterOf(e)
    if e.kind == "catch" and not seen[name] then
      seen[name] = true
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
  local catches = catchesFor(view.character)

  if view.zone then
    -- What came up in one zone: each item, how many catches had it, and its share of them.
    local here = {}
    for _, e in ipairs(catches) do
      if zoneKey(e) == view.zone then here[#here + 1] = e end
    end
    local counts, nameOf = countItems(here)
    f.heading:SetText(zoneName(view.zone, view.zoneName))
    f.summary:SetText(("%d catches"):format(#here))
    f.firstColumn:SetText("Item")
    f.backButton:Show()
    local lines = {}
    for _, key in ipairs(byCount(counts, nameOf)) do
      lines[#lines + 1] = { name = nameOf(key), count = counts[key], total = #here }
    end
    if #lines == 0 then lines[1] = { name = "No catches here for this character." } end
    showLines(lines)
    return
  end

  -- Every zone with its number of catches and share of all catches.
  local counts, stored = {}, {}
  for _, e in ipairs(catches) do
    local key = zoneKey(e)
    counts[key] = (counts[key] or 0) + 1
    stored[key] = e.zone or stored[key]
  end
  local function nameOf(key) return zoneName(key, stored[key]) end
  f.heading:SetText("Catches per zone")
  f.summary:SetText(("%d catches, %d this session. Click a zone for what you caught there.")
    :format(#catches, countThisSession(catches)))
  f.firstColumn:SetText("Zone")
  f.backButton:Hide()
  local lines = {}
  for _, key in ipairs(byCount(counts, nameOf)) do
    lines[#lines + 1] = { name = nameOf(key), count = counts[key], total = #catches, zone = key }
  end
  if #lines == 0 then lines[1] = { name = "No catches yet." } end
  showLines(lines)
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

  -- Which character's catches to show: click for the next one, right-click for the previous.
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
  characterButton:SetScript("OnEnter", function(self)
    GameTooltip:SetOwner(self, "ANCHOR_TOP")
    GameTooltip:AddLine("Click for the next character, right-click for the previous.", 1, 1, 1, true)
    GameTooltip:Show()
  end)
  characterButton:SetScript("OnLeave", function() GameTooltip:Hide() end)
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
  countHeader:SetText("Catches")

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
    local all = catchesFor(nil)
    local mine = catchesFor((playerName()))
    GameTooltip:SetOwner(self, "ANCHOR_LEFT")
    GameTooltip:AddLine("Fish Log")
    GameTooltip:AddDoubleLine("This character:", ("%d (%d this session)"):format(#mine, countThisSession(mine)), 1, 0.82, 0, 1, 1, 1)
    GameTooltip:AddDoubleLine("All characters:", tostring(#all), 1, 0.82, 0, 1, 1, 1)
    GameTooltip:AddLine("Click to see catches per zone. Drag to move.", 0.6, 0.6, 0.6)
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
for _, event in ipairs({ "LOOT_READY", "LOOT_OPENED", "LOOT_CLOSED", "PLAYER_LOGIN", "GET_ITEM_INFO_RECEIVED" }) do
  pcall(frame.RegisterEvent, frame, event) -- LOOT_READY is missing from some clients
end
frame:SetScript("OnEvent", function(_, event)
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
    elseif not ok and not warned then
      warned = true
      say("something went wrong, this catch may be missing from the log: " .. tostring(result))
    end
  elseif event == "LOOT_CLOSED" then
    recorded = false
  elseif event == "PLAYER_LOGIN" then
    -- Saved settings (the button's position) are loaded by now.
    local ok, err = pcall(createMinimapButton)
    if not ok then say("could not add the minimap button: " .. tostring(err)) end
    say(("%d catches recorded so far. Click the minimap button or type /fishlog."):format(#catchesFor(nil)))
  end
end)

SLASH_FISHLOG1 = "/fishlog"
SlashCmdList.FISHLOG = function(arg)
  arg = (arg or ""):lower():match("^%s*(.-)%s*$")
  if arg ~= "zone" then
    toggleWindow()
    return
  end
  local zone = try(GetRealZoneText)
  local mapID = readable(try(C_Map.GetBestMapForUnit, "player"))
  local key = type(mapID) == "number" and zoneMapOf(mapID) or zone
  local here = {}
  for _, e in ipairs(catchesFor(nil)) do
    if zoneKey(e) == key then here[#here + 1] = e end
  end
  local counts, nameOf = countItems(here)
  say(("%d catches in %s."):format(#here, zoneName(key, zone) or "this zone"))
  for _, item in ipairs(byCount(counts, nameOf)) do
    print(("  %s: %d (%d%%)"):format(nameOf(item), counts[item], math.floor(100 * counts[item] / #here + 0.5)))
  end
end
