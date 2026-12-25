' Background preset: colour + blob picture (pkg:/images/bg-blobs.png, made by scripts/build-roku.sh from
' the design's bg preset; without a picture only the colour is shown).
sub init()
    m.base = m.top.findNode("base")
    m.blobs = m.top.findNode("blobs")
    m.top.observeField("color", "OnColor")
    m.top.observeField("zColor", "OnZColor")
    m.top.observeField("showBlobs", "OnShowBlobs")
    OnColor()
    OnShowBlobs()
end sub

sub OnColor()
    ' "color" is a colorString field (the Roku turns hex text into a colour). Newer Roku OS may refuse
    ' hex text (then 0); the float zColor (AARRGGBB as signed 32-bit number) is the fallback and wins
    ' when it is set. Shown: m.base.color; tests read m.cur.
    c = m.top.color
    if type(c) = "roInt" or type(c) = "Integer" then
        if c <> 0 then m.base.color = c
    end if
    z = m.top.zColor
    if z <> 0 then m.base.color = Int(z)
    m.cur = m.base.color
end sub

sub OnZColor()
    OnColor()
end sub

sub OnShowBlobs()
    m.blobs.visible = (m.top.showBlobs = true)
end sub
