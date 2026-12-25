' RoomDeck TV 3.4.0 for Roku: the home (room "Lounge") drawn natively, like RoomDeck TV for Samsung.
' Reads the room config from the package (pkg:/room/room.json, built by scripts/build-roku.sh from the
' design "Lounge" of RoomDeck Studio 5.2.0 for RoomDeck TV 3.4.0): background preset (colour + blob
' picture), clock and date (roDateTime = the Roku's own clock), the tiles as glass cards (Tile component)
' and the hint line. RoomDeck TV's own tiles are "xl" cards in one row: the same here (arrows move the
' focus, OK selects, Back leaves the channel to the Roku home).
' A Roku channel cannot start other channels: OK on a tile tells which app to open on the Roku home, an
' HDMI tile tells to use the Inputs key. The tiles are shortcuts on the Roku's home row (the channel).
' Plain BrightScript + standard SceneGraph nodes (Label, Poster, Rectangle, Group, Timer); no browser
' view, no network, no account. A real Roku TV was not available here: see docs/ROKU.md for what was
' checked (node tests for the text logic, the brs-engine simulator for the scene) and what not.

function Cs(v, dflt) as Float
    ' a number from the design JSON (integer or float); dflt when missing
    if v = invalid then return dflt
    return v * 1.0
end function

function Pad2(n as Integer) as String
    if n < 10 then return "0" + n.ToStr()
    return n.ToStr()
end function

function Months() as Object
    return ["", "Januar", "Februar", "M\u00e4rz", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"]
end function

function Days() as Object
    return ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"]
end function

function ClockText(d as Object, t as Object) as String
    ' d = design, t = {h, mi, s} (or invalid -> "--:--")
    if t = invalid then return "--:--"
    if d <> invalid and d["clock"] = "off" then return ""
    h = t.h
    ap = ""
    if d <> invalid and d["time"] = "12"
        h = t.h mod 12
        if h = 0 then h = 12
        ap = " AM"
        if t.h >= 12 then ap = " PM"
    end if
    s = Pad2(h) + ":" + Pad2(t.mi)
    if d <> invalid and d["seconds"] = "on" then s = s + ":" + Pad2(t.s)
    return s + ap
end function

function DateText(d as Object, t as Object) as String
    if t = invalid then return ""
    if d <> invalid and d["date"] = "off" then return ""
    dy = Days()
    mo = Months()
    wd = dy[t.wd mod 7]
    if d <> invalid and d["date"] = "long" then return wd + ", " + t.d.ToStr() + ". " + mo[t.mo mod 13]
    if d <> invalid and d["date"] = "num" then return Pad2(t.d) + "." + Pad2(t.mo) + "." + t.y.ToStr()
    return Pad2(t.d) + "." + Pad2(t.mo) + "."
end function

function ClockNow() as Object
    dt = CreateObject("roDateTime")
    o = {}
    o.h = dt.GetHours()
    o.mi = dt.GetMinutes()
    o.s = dt.GetSeconds()
    o.y = dt.GetYear()
    o.mo = dt.GetMonth()
    o.d = dt.GetDayOfMonth()
    o.wd = dt.GetDayOfWeek()
    return o
end function

function RoomCfg() as Object
    raw = ReadAsciiFile("pkg:/room/room.json")
    if raw = "" then return invalid
    cfg = ParseJson(raw)
    if cfg = invalid then return invalid
    if cfg["design"] = invalid then return invalid
    return cfg
end function

function Design() as Object
    if m.cfg = invalid then return invalid
    return m.cfg["design"]
end function

function InkWaiter(name as String) as String
    if name = "warm" then return "0xFFFFE6C7FF"
    if name = "ice" then return "0xFFBFE6FFFF"
    if name = "mint" then return "0xFFB8FFE0FF"
    if name = "rose" then return "0xFFFFC9DEFF"
    if name = "gold" then return "0xFFFFE39AFF"
    return "0xFFFFFFFF"
end function

function IconHex(t as Object) as String
    ' tile colour text from the design (icon preset or tileAccent) as "0xAARRGGBB"
    acc = "mint"
    d = Design()
    if d <> invalid and d["tileAccent"] <> invalid then acc = d["tileAccent"]
    ic = ""
    if t <> invalid and t["icon"] <> invalid then ic = t["icon"]
    pm = CreateObject("roRegex", "^preset:([a-z0-9]+)$", "").Match(ic)
    if pm.Count() > 1 then
        preset = pm[1]
        if preset = "youtube" then return "0xFFE62E2EFF"
        if preset = "netflix" then return "0xFF141418FF"
        if preset = "prime" then return "0xFF0B5FC0FF"
        if preset = "disney" then return "0xFF13225CFF"
        if preset = "appletv" then return "0xFF1F1F24FF"
        if preset = "browser" then return "0xFF2C6FD6FF"
        if preset = "archivetune" then return "0xFF7C3AEDFF"
        if preset = "music" then return "0xFF16A34AFF"
        if preset = "game" then return "0xFF9333EAFF"
        if preset = "settings" then return "0xFF475569FF"
    end if
    if acc = "blue" then return "0xFF3B82F6FF"
    if acc = "pink" then return "0xFFEC4899FF"
    if acc = "amber" then return "0xFFF59E0BFF"
    if acc = "violet" then return "0xFF8B5CF6FF"
    if acc = "red" then return "0xFFEF4444FF"
    if acc = "cyan" then return "0xFF06B6D4FF"
    if acc = "lime" then return "0xFF84CC16FF"
    if acc = "orange" then return "0xFFF97316FF"
    if acc = "white" then return "0xFFFFFFFF"
    return "0xFF10B981FF"
end function

function IconName(t as Object) as String
    ' picture name for Tile (pkg:/images/icons/<name>.png): from "preset:<name>", a known name as is,
    ' a hdmi tile gets the "game" picture (a controller), anything else "rd" (RoomDeck mark)
    if t = invalid then return "rd"
    ic = ""
    if t["icon"] <> invalid then ic = t["icon"]
    pm = CreateObject("roRegex", "^preset:([a-z0-9]+)$", "").Match(ic)
    if pm.Count() > 1 then return pm[1]
    if ic = "youtube" or ic = "netflix" or ic = "prime" or ic = "disney" or ic = "appletv" or ic = "browser" or ic = "music" or ic = "game" or ic = "settings" or ic = "archivetune" or ic = "rd" then return ic
    if t["kind"] = "hdmi" then return "game"
    return "rd"
end function

function HexVal(hex as String) as Integer
    ' "0xAARRGGBB" -> signed 32-bit colour integer (same bits)
    h = hex
    if h.left(2) = "0x" then h = h.mid(2)
    v = 0
    for i = 0 to h.len() - 1
        c = h.mid(i, 1)
        n = -1
        if c >= "0" and c <= "9" then n = Asc(c) - 48
        if c >= "a" and c <= "f" then n = Asc(c) - 87
        if c >= "A" and c <= "F" then n = Asc(c) - 55
        if n >= 0 then v = v * 16 + n
    end for
    if v > 2147483647 then v = v - 4294967296
    return v
end function

sub ApplyClock()
    t = ClockNow()
    d = Design()
    m.clockNode.text = ClockText(d, t)
    m.dateNode.text = DateText(d, t)
end sub

sub ApplyLook()
    d = Design()
    bg = m.top.findNode("bg")
    if bg <> invalid and d <> invalid
        pm = CreateObject("roRegex", "^preset:([a-z]+)$", "").Match(d["bg"])
        if pm.Count() > 1 and m.cfg["backgrounds"] <> invalid and m.cfg["backgrounds"][pm[1]] <> invalid
            pre = m.cfg["backgrounds"][pm[1]]
            if pre["color"] <> invalid then bg.color = pre["color"]
            if pre["zColor"] <> invalid then bg.zColor = pre["zColor"] * 1.0
            bg.showBlobs = true
        end if
    end if
    col = HexVal("0xFFFFFFFF")
    if d <> invalid and d["ink"] <> invalid then col = HexVal(InkWaiter(d["ink"]))
    m.clockNode.color = col
    m.dateNode.color = col
    if d <> invalid
        m.clockNode.translation = [Cs(d["clockX"], 96) - 14, Cs(d["clockY"], 62) - 16]
        m.dateNode.translation = [Cs(d["dateX"], 96) - 10, Cs(d["dateY"], 240) - 8]
    end if
end sub

sub BuildTiles()
    group = m.top.findNode("tiles")
    group.removeChildrenIndex(group.getChildCount(), 0)
    m.tiles = []
    d = Design()
    if d <> invalid and d["tiles"] <> invalid
        for each t in d["tiles"]
            if t = invalid then continue for
            tile = CreateObject("roSGNode", "Tile")
            tile.tileLabel = t["label"]
            if t["kind"] <> invalid then tile.tileKind = t["kind"]
            tile.iconName = IconName(t)
            group.appendChild(tile)
            m.tiles.push(tile)
            m.tileIdx.push(t)
        end for
    end if
    LayoutTiles()
end sub

sub LayoutTiles()
    ' tiles in one row of "xl" cards (RoomDeck TV's xl size, one tile per screen position); the row
    ' slides so the focused tile is always in view (3 across on 1920 px: 236 wide + 60 gap).
    n = m.tiles.Count()
    if n = 0 then return
    idx = 0
    if m.focusIdx <> invalid then idx = m.focusIdx
    for i = 0 to n - 1
        m.tiles[i].translation = [(i - idx) * 296.0, 0.0]
    end for
end sub

sub RefreshTiles()
    d = Design()
    if d <> invalid and d["tiles"] <> invalid
        for i = 0 to m.tiles.Count() - 1
            t = m.tileIdx[i]
            tile = m.tiles[i]
            tile.tileLabel = t["label"]
            if t["kind"] <> invalid then tile.tileKind = t["kind"]
            tile.iconName = IconName(t)
            tile.iconColor = HexVal(IconHex(t))
        end for
    end if
end sub

sub FocusTile(idx as Integer)
    ' moves the focus ring: the scene tells every tile whether it is the focused one (tile.focusRing),
    ' the Tile component brightens its card. (A SceneGraph focus ring on the Roku itself: the scene has
    ' the focus; the tiles are drawn, not focusable, because a scene cannot hand its focus to children
    ' reliably across Roku OS versions - this works the same everywhere.)
    if m.tiles.Count() = 0 then return
    if idx < 0 then idx = 0
    if idx > m.tiles.Count() - 1 then idx = m.tiles.Count() - 1
    m.focusIdx = idx
    for i = 0 to m.tiles.Count() - 1
        m.tiles[i].focusRing = (i = idx)
    end for
    LayoutTiles()
end sub

sub Activate()
    idx = m.focusIdx
    if idx = invalid then idx = 0
    if idx >= m.tileIdx.Count() then return
    t = m.tileIdx[idx]
    lbl = t["label"]
    kind = t["kind"]
    if kind = "app"
        m.hintNode.text = lbl + ": auf dem Roku \u00fcber Start > Apps > " + lbl + " \u00f6ffnen (eine Roku-App startet keine andere App)."
    else if kind = "hdmi"
        m.hintNode.text = lbl + ": Roku-Fernbedienung > Eing\u00e4nge (eine App kann keinen HDMI-Eingang schalten)."
    else
        m.hintNode.text = lbl + ": diese Kachel gibt es auf dem Roku nicht."
    end if
end sub

function onKeyEvent(key as String, press as Boolean) as Boolean
    if press = false then return false
    k = LCase(key)
    ' the simulator (brs-engine) sends "OK"; a Roku sends "select"
    if k = "ok" or k = "select" then k = "ok"
    if k = "back"
        print "RoomDeckKey {""back"": true}"
        m.top.close = true
        return true
    else if k = "ok"
        Activate()
        LogState("ok")
        return true
    else if k = "left"
        if m.focusIdx <> invalid then FocusTile(m.focusIdx - 1)
        LogState("focus")
        return true
    else if k = "right"
        if m.focusIdx <> invalid then FocusTile(m.focusIdx + 1)
        LogState("focus")
        return true
    end if
    return false
end function

sub Tick()
    ApplyClock()
end sub

sub LogState(when as String)
    ' one line for the node tests, after the start and after every key (a real Roku: debug console only):
    '   RoomDeckState {"clock":"16:14","date":"Freitag, 25. Dezember","tiles":3,"focus":0,"tile":"YouTube",
    '                  "hint":"...","when":"focus"}
    st = {}
    st.clock = m.clockNode.text
    st.date = m.dateNode.text
    st.tiles = m.tiles.Count()
    st.tile = ""
    if m.tiles.Count() > 0 then st.tile = m.tileIdx[0]["label"]
    st.focus = m.focusIdx
    st.hint = m.hintNode.text
    st.when = when
    st.icons = []
    for i = 0 to m.tiles.Count() - 1
        st.icons.push(m.tiles[i].iconName)
    end for
    print "RoomDeckState "; FormatJson(st)
end sub

sub init()
    m.tileIdx = []
    m.tiles = []
    m.focusIdx = 0
    m.cfg = RoomCfg()
    m.clockNode = m.top.findNode("clock")
    m.dateNode = m.top.findNode("date")
    m.hintNode = m.top.findNode("hint")
    ApplyLook()
    ApplyClock()
    BuildTiles()
    RefreshTiles()
    m.hintLine = "OK = Kachel  \u00b7  Pfeile = Navigieren  \u00b7  Zur\u00fcck = Roku-Startseite"
    if m.cfg <> invalid and m.cfg["hint"] <> invalid then m.hintLine = m.cfg["hint"]
    m.hintNode.text = m.hintLine
    m.timer = CreateObject("roSGNode", "Timer")
    m.timer.duration = 1.0
    m.timer.repeat = true
    m.timer.observeField("fire", "Tick")
    m.top.appendChild(m.timer)
    m.timer.control = "start"
    FocusTile(0)
    LogState("start")
end sub
