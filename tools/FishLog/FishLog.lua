-- Fish Log
--
-- Records every fishing catch: what came up, the zone and spot, your fishing skill and the
-- server time. It only reads game information; it changes nothing in the game.
--
-- The log is written when you log out or type /reload, to
--   WTF\Account\<account>\SavedVariables\FishLog.lua
--
-- A button on the minimap edge (drag it to move it) opens a window with your catches per
-- zone. /fishlog opens it too; /fishlog zone prints what you caught in the current zone.
--
-- WoW Forever runs a modern client: older functions such as GetSpellInfo and
-- GetSkillLineInfo are gone, and some unit information can come back as a protected
-- "secret" value that throws when read. Every game call below is guarded so a missing
-- or protected one only leaves that detail out of the log.

FishLogDB = FishLogDB or {}

local FISHING_SKILL_LINE = 356
local ICON = "Interface\\Icons\\Trade_Fishing"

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

--- Catches per zone, most first, plus the overall and this-session totals.
local function catchesByZone()
  local counts, total, session = {}, 0, 0
  for _, e in ipairs(entries()) do
    if e.kind == "catch" then
      local zone = e.zone or "Unknown"
      counts[zone] = (counts[zone] or 0) + 1
      total = total + 1
      if (e.time or 0) >= sessionStart then session = session + 1 end
    end
  end
  local zones = {}
  for zone in pairs(counts) do zones[#zones + 1] = zone end
  table.sort(zones, function(a, b)
    if counts[a] ~= counts[b] then return counts[a] > counts[b] end
    return a < b
  end)
  return zones, counts, total, session
end

---------------------------------------------------------------------------
-- Recording catches
---------------------------------------------------------------------------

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
  FishLogDB.version = 3
  FishLogDB.build = FishLogDB.build or select(4, try(GetBuildInfo))
  FishLogDB.entries = FishLogDB.entries or {}
  table.insert(FishLogDB.entries, newCatch(items))
  return true
end

---------------------------------------------------------------------------
-- Window: catches per zone
---------------------------------------------------------------------------

local window

local function refreshWindow()
  if not window or not window:IsShown() then return end
  local zones, counts, total, session = catchesByZone()
  window.summary:SetText(("%d catches in all, %d this session"):format(total, session))
  local names, numbers = {}, {}
  for _, zone in ipairs(zones) do
    names[#names + 1] = zone
    numbers[#numbers + 1] = tostring(counts[zone])
  end
  if #zones == 0 then names[1] = "No catches yet." end
  window.names:SetText(table.concat(names, "\n"))
  window.numbers:SetText(table.concat(numbers, "\n"))
  window.content:SetHeight(math.max(1, window.names:GetStringHeight()))
end

local function createWindow()
  local f = CreateFrame("Frame", "FishLogFrame", UIParent, "BackdropTemplate")
  f:SetSize(260, 320)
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

  local icon = f:CreateTexture(nil, "ARTWORK")
  icon:SetSize(20, 20)
  icon:SetPoint("TOPLEFT", 14, -12)
  icon:SetTexture(ICON)
  local title = f:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  title:SetPoint("LEFT", icon, "RIGHT", 6, 0)
  title:SetText("Fish Log")
  local close = CreateFrame("Button", nil, f, "UIPanelCloseButton")
  close:SetPoint("TOPRIGHT", -2, -2)

  f.summary = f:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  f.summary:SetPoint("TOPLEFT", 14, -40)

  local zoneHeader = f:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  zoneHeader:SetPoint("TOPLEFT", 14, -60)
  zoneHeader:SetText("Zone")
  local countHeader = f:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  countHeader:SetPoint("TOPRIGHT", -32, -60)
  countHeader:SetText("Catches")

  -- The list scrolls when there are more zones than fit.
  local scroll = CreateFrame("ScrollFrame", nil, f, "UIPanelScrollFrameTemplate")
  scroll:SetPoint("TOPLEFT", 14, -76)
  scroll:SetPoint("BOTTOMRIGHT", -32, 14)
  local content = CreateFrame("Frame", nil, scroll)
  content:SetSize(214, 1)
  scroll:SetScrollChild(content)
  f.content = content
  f.names = content:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  f.names:SetPoint("TOPLEFT")
  f.names:SetJustifyH("LEFT")
  f.numbers = content:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  f.numbers:SetPoint("TOPRIGHT")
  f.numbers:SetJustifyH("RIGHT")
  for _, text in ipairs({ f.names, f.numbers }) do
    text:SetJustifyV("TOP")
    text:SetSpacing(4) -- the same on both columns, so each count lines up with its zone
  end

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
    local _, _, total, session = catchesByZone()
    GameTooltip:SetOwner(self, "ANCHOR_LEFT")
    GameTooltip:AddLine("Fish Log")
    GameTooltip:AddDoubleLine("Catches:", ("%d (%d this session)"):format(total, session), 1, 0.82, 0, 1, 1, 1)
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
for _, event in ipairs({ "LOOT_READY", "LOOT_OPENED", "LOOT_CLOSED", "PLAYER_LOGIN" }) do
  pcall(frame.RegisterEvent, frame, event) -- LOOT_READY is missing from some clients
end
frame:SetScript("OnEvent", function(_, event)
  if event == "LOOT_READY" or event == "LOOT_OPENED" then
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
    local _, _, total = catchesByZone()
    say(("%d catches recorded so far. Click the minimap button or type /fishlog."):format(total))
  end
end)

SLASH_FISHLOG1 = "/fishlog"
SlashCmdList.FISHLOG = function(arg)
  arg = (arg or ""):lower():match("^%s*(.-)%s*$")
  if arg ~= "zone" then
    toggleWindow()
    return
  end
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
end
