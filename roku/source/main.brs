' RoomDeck TV 3.4.0 for Roku TVs (TCL Roku TV and others).
' The channel is a small SceneGraph program: components/Main.brs draws the RoomDeck home (room "Lounge")
' natively with Labels, a background and a minutes timer. It does not depend on Roku's browser view
' (roHtmlWidget), which a channel can only use after Roku's certification for public channels.
sub Main()
    screen = CreateObject("roSGScreen")
    m.port = CreateObject("roMessagePort")
    screen.setMessagePort(m.port)
    scene = screen.CreateScene("Main")
    screen.show()
    while true
        msg = wait(60000, m.port)
        if type(msg) = "roSGScreenEvent" then
            if msg.isScreenClosed() then return
        end if
    end while
end sub

