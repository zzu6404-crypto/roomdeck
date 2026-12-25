' One tile: glass card, icon (pkg:/images/icons/<icon>.png, made by scripts/build-roku.sh; the list of
' icons is in the XML: one <Poster> per icon preset, only the chosen one is visible) and the label.
' focusRing = true: the card is brighter (like the focused tile of RoomDeck TV for Samsung).
' iconColor is the tile's colour (glass tint from tileAccent / the icon preset), set by Main.brs.
sub init()
    m.card = m.top.findNode("card")
    m.lbl = m.top.findNode("lbl")
    m.letter = m.top.findNode("letter")
    ' one Poster per icon in Tile.xml (ids "ic-rd", "ic-youtube", ...), listed in m.icons
    m.icons = {}
    nodes = m.top.getChildren(-1, 0)
    for each n in nodes
        if n.id <> invalid and n.id.left(3) = "ic-" then m.icons[n.id.mid(3)] = n
    end for
    m.top.observeField("tileLabel", "OnLabel")
    m.top.observeField("iconLetter", "OnLabel")
    m.top.observeField("iconName", "OnLabel")
    m.top.observeField("focusRing", "OnFocus")
    OnLabel()
    OnFocus()
end sub

sub OnLabel()
    m.lbl.text = m.top.tileLabel
    name = m.top.iconName
    if name = "" then name = m.top.iconLetter
    if name = "" then name = "rd"
    shown = false
    for each k in m.icons
        vis = (k = name)
        m.icons[k].visible = vis
        if vis then shown = true
    end for
    ' a name without a picture: show its first letter instead
    if shown
        m.letter.text = ""
    else
        m.letter.text = name.left(1).upper()
    end if
    m.lbl.text = m.top.tileLabel
end sub

sub OnFocus()
    if m.top.focusRing = true
        m.card.color = 1728053247
        m.card.blurRadius = 0
    else
        m.card.color = 872415231
        m.card.blurRadius = 36
    end if
end sub
