package de.roomdeck.bridge;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;

/**
 * Tiny HTTP server in the phone's WLAN for RoomDeck TV:
 *   GET /design  -> current design JSON
 *   GET /img/... -> uploaded wallpaper / icon images
 *   GET /ping    -> "RoomDeck Studio"
 * Plain Java only, so it runs (and is tested) on a normal JVM as well.
 */
public final class LanServer {
    public static final int DEFAULT_PORT = 8787;

    public interface DesignProvider {
        String designJson();
    }

    private static volatile ServerSocket server;
    private static volatile boolean running = false;
    private static volatile int port = 0;
    private static volatile File imageDir;
    private static volatile DesignProvider provider;

    private LanServer() { }

    /** Starts on the first free port between startPort and startPort + 9. */
    public static synchronized boolean start(File dir, int startPort, DesignProvider p) {
        if (running) return true;
        imageDir = dir;
        provider = p;
        if (dir != null && !dir.exists()) dir.mkdirs();
        for (int p0 = startPort; p0 < startPort + 10; p0++) {
            ServerSocket s = null;
            try {
                s = new ServerSocket();
                s.setReuseAddress(true);
                s.bind(new InetSocketAddress(p0));
                server = s;
                port = p0;
                running = true;
                break;
            } catch (Exception e) {
                if (s != null) try { s.close(); } catch (Exception ignored) { }
            }
        }
        if (!running) return false;
        Thread t = new Thread(new Runnable() {
            public void run() { acceptLoop(); }
        }, "Studio-lan");
        t.setDaemon(true);
        t.start();
        return true;
    }

    public static boolean isRunning() {
        return running;
    }

    public static int port() {
        return port;
    }

    private static void acceptLoop() {
        while (running) {
            try {
                final Socket s = server.accept();
                Thread h = new Thread(new Runnable() {
                    public void run() { handle(s); }
                }, "Studio-lan-req");
                h.setDaemon(true);
                h.start();
            } catch (Exception e) {
                if (!running) return;
            }
        }
    }

    private static void handle(Socket s) {
        try {
            s.setSoTimeout(5000);
            String head = readHead(s.getInputStream());
            if (head.isEmpty()) return;
            String line = head.split("\r?\n")[0];
            String[] parts = line.split(" ");
            if (parts.length < 2 || !"GET".equals(parts[0])) {
                send(s.getOutputStream(), 405, "text/plain; charset=utf-8", "Methode nicht erlaubt".getBytes(StandardCharsets.UTF_8));
                return;
            }
            String path = parts[1];
            int q = path.indexOf('?');
            if (q >= 0) path = path.substring(0, q);

            if (path.equals("/design")) {
                DesignProvider p = provider;
                String json = p == null ? "" : p.designJson();
                if (json == null || json.isEmpty()) json = "{}";
                send(s.getOutputStream(), 200, "application/json; charset=utf-8", json.getBytes(StandardCharsets.UTF_8));
            } else if (path.equals("/ping")) {
                send(s.getOutputStream(), 200, "text/plain; charset=utf-8", "RoomDeck Studio".getBytes(StandardCharsets.UTF_8));
            } else if (path.startsWith("/img/")) {
                String name = path.substring(5);
                File dir = imageDir;
                File f = (dir != null && name.matches("[a-z0-9][a-z0-9-]{1,40}\\.(jpg|png)")) ? new File(dir, name) : null;
                if (f == null || !f.isFile() || f.length() > 3000000) {
                    send(s.getOutputStream(), 404, "text/plain; charset=utf-8", "Bild nicht gefunden".getBytes(StandardCharsets.UTF_8));
                } else {
                    String mime = name.endsWith(".png") ? "image/png" : "image/jpeg";
                    send(s.getOutputStream(), 200, mime, readFile(f));
                }
            } else {
                send(s.getOutputStream(), 404, "text/plain; charset=utf-8", "Nicht gefunden".getBytes(StandardCharsets.UTF_8));
            }
        } catch (Exception ignored) {
        } finally {
            try { s.close(); } catch (Exception ignored) { }
        }
    }

    /** Reads the request line and headers up to the empty line (bounded). */
    private static String readHead(InputStream in) throws Exception {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        int a = 0, b2 = 0, c2 = 0, d2 = 0, c;
        while ((c = in.read()) >= 0 && b.size() < 16384) {
            b.write(c);
            a = b2; b2 = c2; c2 = d2; d2 = c;
            if (a == '\r' && b2 == '\n' && c2 == '\r' && d2 == '\n') break;
        }
        return new String(b.toByteArray(), StandardCharsets.ISO_8859_1);
    }

    private static byte[] readFile(File f) throws Exception {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        InputStream in = new FileInputStream(f);
        try {
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
        } finally {
            in.close();
        }
        return b.toByteArray();
    }

    private static void send(OutputStream o, int code, String mime, byte[] body) throws Exception {
        String reason = code == 200 ? "OK" : (code == 404 ? "Not Found" : (code == 405 ? "Method Not Allowed" : "Error"));
        String h = "HTTP/1.1 " + code + " " + reason + "\r\n"
                + "Content-Type: " + mime + "\r\n"
                + "Content-Length: " + body.length + "\r\n"
                + "Access-Control-Allow-Origin: *\r\n"
                + "Cache-Control: no-store\r\n"
                + "Connection: close\r\n\r\n";
        o.write(h.getBytes(StandardCharsets.ISO_8859_1));
        o.write(body);
        o.flush();
    }
}
