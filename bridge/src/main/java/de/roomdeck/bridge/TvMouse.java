package de.roomdeck.bridge;

import java.util.List;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

/**
 * Mouse for the TV that runs on the phone itself: no chat, no ntfy.
 *
 * Touch events from the mouse page arrive as "move x y" (TV pixels), "click" or "scroll dy".
 * They are queued and sent one by one over the Samsung remote channel (ProcessMouseDevice).
 * Only the newest moves are kept, so the pointer never lags behind the finger.
 * Pure Java, so the whole mouse path can be tested against a mock TV on the desktop.
 */
public final class TvMouse {
    public interface Sender {
        /** Returns true when the event was written to the TV, false when the TV is not connected. */
        boolean send(SamsungTv tv, String event);
    }

    private static final Object LOCK = new Object();
    private static final LinkedBlockingQueue<String> QUEUE = new LinkedBlockingQueue<>(24);
    private static final Sender DEFAULT_SENDER = new Sender() {
        public boolean send(SamsungTv tv, String event) {
            return tv.send(TvProtocol.mouseEventMessage(event));
        }
    };
    private static SamsungTv tv;
    private static Thread worker;
    private static Sender sender = DEFAULT_SENDER;
    private static volatile String lastError = "";

    private TvMouse() { }

    /** Starts the mouse thread. It connects to the TV once (the TV asks "Zulassen" when needed). */
    public static void start(String ip) {
        start(new SamsungTv(ip));
    }

    /** Starts with a prepared TV object (tests use this to pick the TV's ports). */
    public static void start(SamsungTv target) {
        synchronized (LOCK) {
            stopLocked();
            lastError = "";
            tv = target;
            worker = new Thread(new Runnable() {
                public void run() { loop(); }
            }, "TvMouse");
            worker.setDaemon(true);
            worker.start();
        }
    }

    private static void loop() {
        while (true) {
            String ev;
            try {
                ev = QUEUE.poll(150, TimeUnit.MILLISECONDS);
                if (ev != null) {
                    // Keep a steady pace so the TV pointer does not jump or drop moves.
                    long gap = ev.startsWith("move ") ? 22 : 40;
                    if (SamsungTv.TEST_FAST_MOVES) gap = 0;
                    if (gap > 0) Thread.sleep(gap);
                }
            } catch (InterruptedException e) {
                return;   // stopped: a new start() creates a new worker
            }
            SamsungTv t;
            synchronized (LOCK) { t = tv; }
            if (t == null) return;
            try {
                if (ev == null) {
                    if (!t.isConnected()) t.ensure(4000);   // idle: connect, or keep the link alive
                } else if (!sender.send(t, ev)) {
                    lastError = "TV nicht verbunden – tippe auf „Neu verbinden“";
                }
            } catch (Exception e) {
                lastError = "Maus: " + TvLink.shortErr(e);
            }
        }
    }

    public static void stop() {
        synchronized (LOCK) { stopLocked(); }
    }

    private static void stopLocked() {
        SamsungTv t = tv;
        tv = null;
        if (t != null) t.close();
        QUEUE.clear();
        if (worker != null) {
            worker.interrupt();
            worker = null;
        }
    }

    public static void move(int x, int y) { offer("move " + x + " " + y); }
    public static void click() { offer("click"); }
    public static void scroll(int dy) { offer("scroll " + dy); }

    private static void offer(String ev) {
        if (!QUEUE.offer(ev)) {
            if (ev.startsWith("move ")) QUEUE.poll();   // drop the oldest, newest move counts
            QUEUE.offer(ev);
        }
    }

    public static SamsungTv tv() { return tv; }
    public static String lastError() { return lastError; }

    /** For tests: replace the network sender (null = default). */
    public static void setSender(Sender s) { sender = s == null ? DEFAULT_SENDER : s; }

    /**
     * The TV side of the mouse: one remote channel to the TV, plus what the TV sent back.
     * The TV does not confirm mouse moves; the heard texts are only shown as a hint in the app.
     */
    public static final class SamsungTv {
        /** Tests only: no pacing between events. */
        public static boolean TEST_FAST_MOVES = false;

        private final String ip;
        private final int tlsPort, plainPort;
        private final boolean plainFirst;
        private final StringBuilder heard = new StringBuilder();
        private TvLink link;
        private String state = "Noch nicht verbunden";

        /** Real TV: TLS on 8002, plain fallback on 8001 (very old TVs). */
        public SamsungTv(String ip) { this(ip, 8002, 8001, false); }

        /** Tests: which ports to use and whether plain comes first. */
        public SamsungTv(String ip, int tlsPort, int plainPort, boolean plainFirst) {
            this.ip = ip == null ? "" : ip.trim();
            this.tlsPort = tlsPort;
            this.plainPort = plainPort;
            this.plainFirst = plainFirst;
        }

        public String ip() { return ip; }

        /**
         * Connects when needed and waits up to allowMs for the TV. The first time the TV shows a
         * "Zulassen" question; the TV sends ms.channel.connect right after the user taps it.
         */
        public synchronized boolean ensure(int allowMs) {
            if (link != null && link.isOpen()) { state = "Verbunden"; return true; }
            if (ip.isEmpty()) { state = "Keine Fernseher-IP eingetragen"; return false; }
            if (!ip.matches("\\d{1,3}(\\.\\d{1,3}){3}")) { state = "IP ungültig: " + ip; return false; }
            state = "Verbinde mit " + ip + " …";
            TvLink l = plainFirst ? open(ip, plainPort, false, allowMs) : open(ip, tlsPort, true, allowMs);
            if (l == null && tlsPort != plainPort) {
                l = plainFirst ? open(ip, tlsPort, true, allowMs) : open(ip, plainPort, false, allowMs);
            }
            if (l == null) return false;
            link = l;
            state = "Verbunden";
            return true;
        }

        private TvLink open(String host, int port, boolean secure, int allowMs) {
            final TvLink l = new TvLink();
            TvLink.Listener lis = new TvLink.Listener() {
                public void onText(String message) {
                    synchronized (SamsungTv.this) {
                        if (message != null && heard.length() < 4000) heard.append(message).append('\n');
                    }
                }
                public void onClosed(String reason) {
                    synchronized (SamsungTv.this) {
                        if (link == l) { link = null; state = "Verbindung beendet: " + reason; }
                    }
                }
            };
            TvLink.Result r = l.connect(host, port, secure, TvProtocol.remotePath(TvProtocol.APP_NAME, ""),
                    Math.max(1000, allowMs), lis);
            if (r.ok) return l;
            if (!"connect".equals(r.kind)) state = r.error;   // "connect": port not open, try the other one
            return null;
        }

        /** Sends one mouse event; a dropped link is re-opened once and the event sent again. */
        public boolean send(String message) {
            if (message == null) return false;
            for (int attempt = 0; attempt < 2; attempt++) {
                TvLink l;
                synchronized (this) { l = link; }
                if (l == null || !l.isOpen()) {
                    if (!ensure(8000)) return false;
                    synchronized (this) { l = link; }
                }
                if (l == null) return false;
                try {
                    l.send(message);
                    return true;
                } catch (Exception e) {
                    synchronized (this) {
                        if (link == l) { link = null; state = "Senden fehlgeschlagen: " + TvLink.shortErr(e); }
                    }
                }
            }
            return false;
        }

        public synchronized boolean isConnected() { return link != null && link.isOpen(); }
        public synchronized String state() { return state; }

        /** What the TV sent back lately (trimmed to the last 300 characters). */
        public synchronized String lastHeard() {
            String h = heard.toString().trim();
            return h.length() > 300 ? h.substring(h.length() - 300) : h;
        }

        public synchronized void close() {
            TvLink l = link;
            link = null;
            if (l != null) l.close();
        }

        /** For tests: every text the TV sent back that contains the given part. */
        public synchronized List<String> heardContaining(String part) {
            java.util.ArrayList<String> out = new java.util.ArrayList<>();
            for (String line : heard.toString().split("\n")) if (line.contains(part)) out.add(line);
            return out;
        }
    }
}
