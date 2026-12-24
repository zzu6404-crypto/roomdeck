import de.roomdeck.bridge.Json;
import de.roomdeck.bridge.Ntfy;
import de.roomdeck.bridge.NtfyStream;
import de.roomdeck.bridge.SamsungRest;
import de.roomdeck.bridge.TvLink;
import de.roomdeck.bridge.TvMouse;
import de.roomdeck.bridge.TvProtocol;

import java.util.List;

/**
 * Desktop JVM test for the pure-Java bridge classes against local mock servers
 * (see protocol_test.py). This is the closest check to a real TV that can run without one.
 *
 * args: wsConnect wsUnauth wsNoEvent wsSilent ntfyBase restBase topic udpPort mockPort mapTopic
 *
 * The mock TV listens on one plain-WebSocket port (mockPort) for both the bridge's chat path
 * (secure=false) and the phone's own mouse. TvMouse.SamsungTv opens TLS to 8002 first, sees no
 * answer on the mock and falls back to port 8001 - which is mockPort in this test.
 */
public final class MockTest {
    private static int failed = 0;

    private static void check(String name, boolean ok) {
        System.out.println((ok ? "PASS " : "FAIL ") + name);
        if (!ok) failed++;
    }

    public static void main(String[] args) throws Exception {
        int pConnect = Integer.parseInt(args[0]);
        int pUnauth = Integer.parseInt(args[1]);
        int pNoEvent = Integer.parseInt(args[2]);
        int pSilent = Integer.parseInt(args[3]);
        String ntfyBase = "http://127.0.0.1:" + args[4];
        String restBase = "http://127.0.0.1:" + args[5];
        String topic = args[6];
        int udpPort = Integer.parseInt(args[7]);
        int mockPort = Integer.parseInt(args[8]);
        String mapTopic = args[9];
        String loopback = "127.0.0.1";

        // ---- protocol helpers ----
        check("key lauter -> KEY_VOLUP", "KEY_VOLUP".equals(TvProtocol.keyCode("lauter")));
        check("key zurück -> KEY_RETURN", "KEY_RETURN".equals(TvProtocol.keyCode("zurück")));
        check("key OK -> KEY_ENTER", "KEY_ENTER".equals(TvProtocol.keyCode("OK")));
        check("key raw KEY_HOME", "KEY_HOME".equals(TvProtocol.keyCode("KEY_HOME")));
        check("key 7 -> KEY_7", "KEY_7".equals(TvProtocol.keyCode("7")));
        check("key unknown -> null", TvProtocol.keyCode("quatsch") == null);
        check("app youtube", TvProtocol.appIds("YouTube").get(0).equals("111299001912"));
        check("app netflix", TvProtocol.appIds("netflix").get(0).equals("3201907018807"));
        check("app raw id", TvProtocol.appIds("3201901017640").get(0).equals("3201901017640"));
        check("app unknown -> empty", TvProtocol.appIds("gibt es nicht").isEmpty());
        check("app roomdeck tv", TvProtocol.appIds("RoomDeck TV").get(0).equals("RoomDeckTV.Home"));
        String keyMsg = TvProtocol.keyMessage("KEY_VOLUP");
        check("key message shape", keyMsg.contains("\"Cmd\":\"Click\"") && keyMsg.contains("\"DataOfCmd\":\"KEY_VOLUP\"")
                && keyMsg.contains("\"TypeOfRemote\":\"SendRemoteKey\"") && keyMsg.contains("\"method\":\"ms.remote.control\""));
        String textMsg = TvProtocol.textMessage("Hallo Welt");
        check("text message base64", textMsg.contains("\"Cmd\":\"SGFsbG8gV2VsdA==\"") && textMsg.contains("\"DataOfCmd\":\"base64\"")
                && textMsg.contains("SendInputString"));
        check("text end", TvProtocol.textEndMessage().contains("SendInputEnd"));
        String launch = TvProtocol.launchMessage("111299001912");
        check("launch message", launch.contains("ed.apps.launch") && launch.contains("\"appId\":\"111299001912\""));
        String path = TvProtocol.remotePath("RoomDeck Bridge", "tok 1");
        check("remote path", path.startsWith("/api/v2/channels/samsung.remote.control?name=") && path.contains("&token=tok%201"));
        check("json nested string", "tv-1".equals(Json.str("{\"a\":1,\"data\":{\"id\":\"x\",\"token\":\"tv-1\"}}", "token")));
        check("json escaped", "a\"b\nc".equals(Json.str("{\"message\":\"a\\\"b\\nc\"}", "message")));
        check("json number", Json.num("{\"id\":\"m1\",\"time\":1735}", "time", 0) == 1735);

        // ---- mouse messages (phone's own mouse) ----
        check("mouse move message", TvProtocol.mouseMoveMessage(640, 360).equals(
                "{\"method\":\"ms.remote.control\",\"params\":{\"Cmd\":\"Move\",\"Position\":{\"x\":640,\"y\":360,\"Time\":\"0\"},\"TypeOfRemote\":\"ProcessMouseDevice\"}}"));
        check("mouse click message", TvProtocol.mouseClickMessage(-1, -1).equals(
                "{\"method\":\"ms.remote.control\",\"params\":{\"Cmd\":\"LeftClick\",\"TypeOfRemote\":\"ProcessMouseDevice\"}}"));
        check("mouse event move", TvProtocol.mouseEventMessage("move 100 200").contains("\"Cmd\":\"Move\"")
                && TvProtocol.mouseEventMessage("move 100 200").contains("\"x\":100,\"y\":200"));
        check("mouse event click", TvProtocol.mouseEventMessage("click").contains("\"Cmd\":\"LeftClick\""));
        check("mouse event scroll", TvProtocol.mouseEventMessage("scroll -2").contains("\"Cmd\":\"Left\"")
                && TvProtocol.mouseEventMessage("scroll 2").contains("\"Cmd\":\"Right\""));
        check("mouse event junk -> null", TvProtocol.mouseEventMessage("was?") == null);

        // ---- WebSocket connect + token + commands ----
        final StringBuilder got = new StringBuilder();
        final StringBuilder closed = new StringBuilder();
        TvLink.Listener lis = new TvLink.Listener() {
            public void onText(String message) { got.append("TEXT:").append(message).append("\n"); }
            public void onClosed(String reason) { closed.append(reason); }
        };
        TvLink link = new TvLink();
        TvLink.Result r = link.connect("127.0.0.1", pConnect, false, TvProtocol.remotePath(TvProtocol.APP_NAME, ""), 4000, lis);
        check("ws connect ok", r.ok && "ok".equals(r.kind));
        check("ws token kept", "tok-12345678".equals(r.token));
        check("ws connect event seen", got.toString().contains("ms.channel.connect"));
        if (r.ok) {
            link.send(TvProtocol.keyMessage("KEY_VOLUP"));
            link.send(TvProtocol.textMessage("Hallo Welt"));
            link.send(TvProtocol.textEndMessage());
            link.send(TvProtocol.launchMessage("111299001912"));
            Thread.sleep(500);
            check("ws still open", link.isOpen());
            link.close();
            Thread.sleep(200);
            check("ws close by us -> no onClosed", closed.length() == 0);
        }

        // ---- unauthorized ----
        TvLink bad = new TvLink();
        TvLink.Result r2 = bad.connect("127.0.0.1", pUnauth, false, TvProtocol.remotePath(TvProtocol.APP_NAME, ""), 3000, lis);
        check("ws unauthorized detected", !r2.ok && "unauthorized".equals(r2.kind));

        // ---- 101 upgrade but no connect event: must time out as waiting-for-allow ----
        TvLink wait = new TvLink();
        long t0 = System.currentTimeMillis();
        TvLink.Result r3 = wait.connect("127.0.0.1", pNoEvent, false, TvProtocol.remotePath(TvProtocol.APP_NAME, ""), 1200, lis);
        long took = System.currentTimeMillis() - t0;
        check("ws no event -> timeout kind", !r3.ok && "timeout".equals(r3.kind));
        check("ws timeout respected", took >= 1000 && took < 4000);

        // ---- silent port: connection failure kind "connect" (fallback to plain port in the app) ----
        TvLink silent = new TvLink();
        TvLink.Result r4 = silent.connect("127.0.0.1", pSilent, false, TvProtocol.remotePath(TvProtocol.APP_NAME, ""), 800, lis);
        check("ws silent -> connect error", !r4.ok && "connect".equals(r4.kind));

        // ---- ntfy chat link ----
        List<Ntfy.Message> none = Ntfy.poll(ntfyBase, topic, "0", 2000);
        check("ntfy empty at start", none.isEmpty());
        check("ntfy publish 1", Ntfy.publish(ntfyBase, topic, "#100 key lauter"));
        List<Ntfy.Message> one = Ntfy.poll(ntfyBase, topic, "0", 2000);
        check("ntfy poll gets 1", one.size() == 1 && "#100 key lauter".equals(one.get(0).message) && "message".equals(one.get(0).event));
        String firstId = one.isEmpty() ? "0" : one.get(0).id;
        check("ntfy publish 2", Ntfy.publish(ntfyBase, topic, "#101 app youtube"));
        check("ntfy publish 3", Ntfy.publish(ntfyBase, topic, "RDACK 101 OK App geöffnet"));
        List<Ntfy.Message> two = Ntfy.poll(ntfyBase, topic, firstId, 2000);
        check("ntfy poll since id gets the 2 new", two.size() == 2 && "#101 app youtube".equals(two.get(0).message)
                && "RDACK 101 OK App geöffnet".equals(two.get(1).message));
        check("ntfy poll since latest is empty", Ntfy.poll(ntfyBase, topic, two.get(1).id, 2000).isEmpty());

        // ---- live stream (one long request, no poll=1) ----
        final java.util.List<String> streamed = new java.util.ArrayList<>();
        final Thread st = new Thread(new Runnable() {
            public void run() {
                try {
                    NtfyStream.run(ntfyBase, topic, "1m", 6000, new NtfyStream.Handler() {
                        public void onMessage(Ntfy.Message m) {
                            if ("message".equals(m.event)) streamed.add(m.message);
                        }
                        public boolean keepGoing() { return true; }
                    });
                } catch (Exception ignored) { }
            }
        });
        st.start();
        Thread.sleep(600);
        Ntfy.publish(ntfyBase, topic, "#200 key home");
        Ntfy.publish(ntfyBase, topic, "#201 app youtube");
        Thread.sleep(1500);
        check("stream got 2 live messages without polling", streamed.size() == 2 && "#200 key home".equals(streamed.get(0))
                && "#201 app youtube".equals(streamed.get(1)));
        check("stream ignores nothing extra (0 extra)", streamed.size() == 2);

        // ---- offline join (ntfy: the phone says "I am here" on the chat topic) ----
        check("join ok", Ntfy.join(ntfyBase, mapTopic, ntfyBase + "/" + mapTopic, "RoDeck-RoomDeck", 0));
        check("join skipped (battery dialog) sends nothing", !Ntfy.join(ntfyBase, mapTopic, ntfyBase + "/" + mapTopic, "RoDeck", 3));
        List<Ntfy.Message> joined = Ntfy.poll(ntfyBase, mapTopic, "0", 2000);
        check("join 1 message, event open", joined.size() == 1 && "open".equals(joined.get(0).event)
                && joined.get(0).message.contains("\"name\":\"RoDeck-RoomDeck\""));

        // ---- REST + Wake-on-LAN ----
        String info = SamsungRest.get(restBase + "/api/v2/", 3000);
        check("rest /api/v2/ name", info != null && "Mock TV".equals(Json.str(info, "name")));
        check("rest /api/v2/ mac", info != null && "aa:bb:cc:dd:ee:ff".equals(Json.str(info, "wifiMac")));
        check("rest app launch true", SamsungRest.launchAppAt(restBase, "111299001912"));
        check("rest app launch false", !SamsungRest.launchAppAt(restBase, "000000"));
        check("magic packet 102 bytes", SamsungRest.magicPacket("aa:bb:cc:dd:ee:ff").length == 102);
        check("magic packet bad mac -> null", SamsungRest.magicPacket("zz") == null);
        check("wol sent", SamsungRest.wakeOnLan("aa:bb:cc:dd:ee:ff", "127.0.0.1", new int[]{udpPort}));
        Thread.sleep(300);

        // ---- the phone's own mouse (TvMouse) against a mock TV on mockPort ----
        final java.util.List<String> mouseSent = new java.util.concurrent.CopyOnWriteArrayList<>();
        TvMouse.setSender(new TvMouse.Sender() {
            public boolean send(TvMouse.SamsungTv t, String event) {
                mouseSent.add(event);
                return t.send(TvProtocol.mouseEventMessage(event));
            }
        });
        TvMouse.SamsungTv.TEST_FAST_MOVES = true;
        TvMouse.start(new TvMouse.SamsungTv(loopback, mockPort, mockPort, true));
        long end = System.currentTimeMillis() + 12000;
        while (System.currentTimeMillis() < end) {
            TvMouse.SamsungTv live = TvMouse.tv();
            if (live != null && live.isConnected()) break;
            Thread.sleep(100);
        }
        TvMouse.SamsungTv live = TvMouse.tv();
        check("mouse connects to the TV", live != null && live.isConnected());
        for (int i = 0; i < 12; i++) { TvMouse.move(100 + i * 50, 200 + i * 20); Thread.sleep(12); }
        Thread.sleep(600);
        TvMouse.click();
        Thread.sleep(200);
        TvMouse.scroll(1);
        Thread.sleep(400);
        // moves dropped by the queue are fine; the last move and the click must be on their way
        check("mouse sent moves", mouseSent.toString().contains("move "));
        check("mouse sent the newest move", mouseSent.toString().contains("move 650 420"));
        check("mouse sent the click", mouseSent.contains("click"));
        check("mouse sent the scroll", mouseSent.contains("scroll 1"));
        TvMouse.stop();
        Thread.sleep(200);
        check("mouse stopped -> disconnected", !live.isConnected());

        // open the mouse page again: a new link must send again at once (no "allow" question any more)
        mouseSent.clear();
        TvMouse.start(new TvMouse.SamsungTv(loopback, mockPort, mockPort, true));   // same TV ports, same object: no token needed
        long end2 = System.currentTimeMillis() + 12000;
        while (System.currentTimeMillis() < end2) {
            TvMouse.SamsungTv again = TvMouse.tv();
            if (again != null && again.isConnected()) break;
            Thread.sleep(100);
        }
        TvMouse.move(900, 500);
        Thread.sleep(300);
        TvMouse.click();
        Thread.sleep(400);
        check("mouse reopened -> move sent again", mouseSent.contains("move 900 500"));
        check("mouse reopened -> click sent again", mouseSent.contains("click"));
        TvMouse.stop();
        Thread.sleep(200);
        // the mock TV log must hold these messages (checked in protocol_test.py)

        System.out.println(failed == 0 ? "ALL OK" : ("FAILED " + failed));
        System.exit(failed == 0 ? 0 : 1);
    }
}
