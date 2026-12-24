package de.roomdeck.bridge;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.ConnectException;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.security.cert.X509Certificate;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLException;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509TrustManager;

/**
 * Small WebSocket client for the Samsung Tizen remote channel (RFC 6455 text frames).
 * Plain Java so the same class is tested on a desktop JVM against a mock server.
 *
 * TLS: the TV uses a self-signed certificate, so the socket accepts any certificate.
 * It is only ever opened to a private address on the user's own home network.
 */
public final class TvLink {
    public interface Listener {
        void onText(String message);
        void onClosed(String reason);
    }

    public static final class Result {
        public final boolean ok;
        public final String kind;   // ok, unauthorized, timeout, declined, connect
        public final String error;
        public final String token;

        Result(boolean ok, String kind, String error, String token) {
            this.ok = ok; this.kind = kind; this.error = error; this.token = token;
        }
    }

    private static final X509TrustManager TRUST_ALL = new X509TrustManager() {
        public void checkClientTrusted(X509Certificate[] c, String a) { }
        public void checkServerTrusted(X509Certificate[] c, String a) { }
        public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; }
    };

    private final SecureRandom random = new SecureRandom();
    private final CountDownLatch first = new CountDownLatch(1);
    private Socket socket;
    private InputStream in;
    private OutputStream out;
    private volatile boolean open;
    private volatile boolean closingByUs;
    private volatile String firstEvent;
    private volatile Listener listener;
    public volatile String token;

    /**
     * Opens the socket, performs the WebSocket handshake and waits up to allowTimeoutMs for the
     * TV's "ms.channel.connect" event (the TV asks "Allow" on screen when no token is known yet).
     */
    public Result connect(String host, int port, boolean secure, String pathAndQuery, int allowTimeoutMs, Listener l) {
        listener = l;
        token = null;
        firstEvent = null;
        try {
            socket = openSocket(host, port, secure);
            socket.setSoTimeout(8000);
            in = socket.getInputStream();
            out = socket.getOutputStream();
            String key = key();
            String req = "GET " + pathAndQuery + " HTTP/1.1\r\n"
                    + "Host: " + host + ":" + port + "\r\n"
                    + "Upgrade: websocket\r\n"
                    + "Connection: Upgrade\r\n"
                    + "Sec-WebSocket-Key: " + key + "\r\n"
                    + "Sec-WebSocket-Version: 13\r\n\r\n";
            out.write(req.getBytes(StandardCharsets.US_ASCII));
            out.flush();
            String status = readHeaders(in);
            if (status == null || status.indexOf(" 101") < 0) {
                close();
                return new Result(false, "connect", "Der Fernseher hat die Fernbedienung nicht angenommen (" + (status == null ? "keine Antwort" : status.trim()) + ").", null);
            }
            open = true;
            socket.setSoTimeout(0);
            Thread reader = new Thread(new Runnable() {
                public void run() { readLoop(); }
            }, "TvLink-reader");
            reader.setDaemon(true);
            reader.start();
        } catch (Exception e) {
            close();
            return new Result(false, "connect", "Verbindung fehlgeschlagen (" + shortErr(e) + ")", null);
        }
        boolean done;
        try {
            done = first.await(Math.max(1000, allowTimeoutMs), TimeUnit.MILLISECONDS);
        } catch (InterruptedException e) {
            done = false;
        }
        String ev = firstEvent;
        if (!done) {
            close();
            return new Result(false, "timeout", "Der Fernseher hat nicht geantwortet. Auf dem TV erscheint gleich eine Frage – tippe dort auf Zulassen.", null);
        }
        if ("connect".equals(ev)) {
            startHeartbeat();
            return new Result(true, "ok", null, token);
        }
        String err = "unauthorized".equals(ev)
                ? "Der Fernseher hat abgelehnt. Nochmal verbinden und am TV auf Zulassen tippen."
                : "Der Fernseher hat die Verbindung abgelehnt (" + ev + ").";
        close();
        return new Result(false, "unauthorized".equals(ev) ? "unauthorized" : "declined", err, null);
    }

    private static Socket openSocket(String host, int port, boolean secure) throws Exception {
        if (!secure) {
            Socket s = new Socket();
            s.connect(new InetSocketAddress(host, port), 4000);
            return s;
        }
        SSLContext ctx = SSLContext.getInstance("TLS");
        ctx.init(null, new TrustManager[]{TRUST_ALL}, new SecureRandom());
        SSLSocket s = (SSLSocket) ctx.getSocketFactory().createSocket();
        s.connect(new InetSocketAddress(host, port), 4000);
        s.startHandshake();
        return s;
    }

    public boolean isOpen() { return open; }

    public void send(String text) throws IOException {
        if (!open) throw new IOException("nicht verbunden");
        sendFrame(0x1, text.getBytes(StandardCharsets.UTF_8));
    }

    public void close() {
        closingByUs = true;
        open = false;
        try { if (socket != null) socket.close(); } catch (Exception ignored) { }
        first.countDown();
    }

    // ---- internals ----

    private String key() {
        byte[] b = new byte[16];
        random.nextBytes(b);
        return java.util.Base64.getEncoder().encodeToString(b);
    }

    private static String readHeaders(InputStream in) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        int matched = 0;
        while (b.size() < 8192) {
            int c = in.read();
            if (c < 0) return b.size() == 0 ? null : b.toString("US-ASCII");
            b.write(c);
            if ((matched == 0 || matched == 2) && c == '\r') matched++;
            else if ((matched == 1 || matched == 3) && c == '\n') matched++;
            else matched = c == '\r' ? 1 : 0;
            if (matched == 4) break;
        }
        String all = b.toString("US-ASCII");
        int eol = all.indexOf("\r\n");
        return eol < 0 ? all : all.substring(0, eol);
    }

    private void startHeartbeat() {
        Thread hb = new Thread(new Runnable() {
            public void run() {
                while (open) {
                    try { Thread.sleep(25000); } catch (InterruptedException e) { return; }
                    if (open) {
                        try { sendFrame(0x9, new byte[0]); } catch (Exception e) { return; }
                    }
                }
            }
        }, "TvLink-ping");
        hb.setDaemon(true);
        hb.start();
    }

    private void readLoop() {
        String reason = "Verbindung zum Fernseher beendet";
        try {
            ByteArrayOutputStream frag = null;
            while (open) {
                int b0 = in.read();
                if (b0 < 0) break;
                int b1 = in.read();
                if (b1 < 0) break;
                boolean fin = (b0 & 0x80) != 0;
                int op = b0 & 0x0F;
                boolean masked = (b1 & 0x80) != 0;
                long len = b1 & 0x7F;
                if (len == 126) len = ((long) readByte(in) << 8) | readByte(in);
                else if (len == 127) { len = 0; for (int i = 0; i < 8; i++) len = (len << 8) | readByte(in); }
                if (len < 0 || len > (1L << 20)) { reason = "Datenframe zu groß"; break; }
                byte[] mask = null;
                if (masked) { mask = readN(in, 4); }
                byte[] payload = readN(in, (int) len);
                if (masked) for (int i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
                if (op == 0x9) { sendFrame(0xA, payload); continue; }   // ping -> pong
                if (op == 0xA) continue;                                 // pong
                if (op == 0x8) {
                    reason = "Der Fernseher hat die Verbindung geschlossen";
                    try { sendFrame(0x8, new byte[0]); } catch (Exception ignored) { }
                    break;
                }
                if (op == 0x1 || op == 0x0) {
                    if (op == 0x1) frag = new ByteArrayOutputStream();
                    if (frag == null) continue;
                    frag.write(payload);
                    if (fin) {
                        String msg = new String(frag.toByteArray(), StandardCharsets.UTF_8);
                        frag = null;
                        handleText(msg);
                    }
                }
            }
        } catch (Exception e) {
            reason = shortErr(e);
        }
        boolean wasOpen = open;
        open = false;
        try { if (socket != null) socket.close(); } catch (Exception ignored) { }
        first.countDown();
        Listener l = listener;
        if (wasOpen && !closingByUs && l != null) l.onClosed(reason);
    }

    private void handleText(String msg) {
        String ev = Json.str(msg, "event");
        if (first.getCount() > 0) {
            if ("ms.channel.connect".equals(ev)) {
                token = Json.str(msg, "token");
                firstEvent = "connect";
                first.countDown();
            } else if ("ms.channel.unauthorized".equals(ev)) {
                firstEvent = "unauthorized";
                first.countDown();
            } else if ("ms.channel.timeOut".equals(ev)) {
                firstEvent = "timeout";
                first.countDown();
            } else if (ev == null && msg.indexOf("ms.channel.connect") >= 0) {
                // Some firmware answers without a clean JSON event field.
                token = Json.str(msg, "token");
                firstEvent = "connect";
                first.countDown();
            }
        }
        Listener l = listener;
        if (l != null) l.onText(msg);
    }

    private void sendFrame(int op, byte[] payload) throws IOException {
        OutputStream o = out;
        if (o == null || !open) throw new IOException("nicht verbunden");
        synchronized (this) {
            ByteArrayOutputStream f = new ByteArrayOutputStream(payload.length + 14);
            f.write(0x80 | op);
            int n = payload.length;
            if (n < 126) f.write(0x80 | n);
            else if (n <= 65535) { f.write(0x80 | 126); f.write((n >> 8) & 0xFF); f.write(n & 0xFF); }
            else {
                f.write(0x80 | 127);
                for (int i = 7; i >= 0; i--) f.write((int) (((long) n) >> (8 * i)) & 0xFF);
            }
            byte[] mask = new byte[4];
            random.nextBytes(mask);
            f.write(mask, 0, 4);
            for (int i = 0; i < n; i++) f.write(payload[i] ^ mask[i & 3]);
            o.write(f.toByteArray());
            o.flush();
        }
    }

    private static int readByte(InputStream in) throws IOException {
        int c = in.read();
        if (c < 0) throw new IOException("Verbindung beendet");
        return c;
    }

    private static byte[] readN(InputStream in, int n) throws IOException {
        byte[] b = new byte[n];
        int off = 0;
        while (off < n) {
            int r = in.read(b, off, n - off);
            if (r < 0) throw new IOException("Verbindung beendet");
            off += r;
        }
        return b;
    }

    /** Short German description of a network error for the UI. */
    public static String shortErr(Throwable e) {
        if (e == null) return "unbekannter Fehler";
        if (e instanceof SocketTimeoutException) return "Zeitüberschreitung";
        if (e instanceof ConnectException) return "Verbindung abgelehnt";
        if (e instanceof UnknownHostException) return "Adresse nicht gefunden";
        if (e instanceof SSLException) return "TLS-Fehler";
        String m = e.getMessage();
        return m == null || m.isEmpty() ? e.getClass().getSimpleName() : m;
    }
}
