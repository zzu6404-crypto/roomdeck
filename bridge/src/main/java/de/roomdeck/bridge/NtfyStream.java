package de.roomdeck.bridge;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * Live chat link: one long HTTP connection to ntfy.sh (JSON stream, no poll=1).
 * The server keeps the request open and sends each new message as one JSON line,
 * so commands arrive within a second. If the stream fails, the caller falls back
 * to polling. Pure Java, testable on the desktop JVM.
 */
public final class NtfyStream {
    public interface Handler {
        void onMessage(Ntfy.Message message);
        /** false = stop the loop (service ended or URL changed). */
        boolean keepGoing();
    }

    private NtfyStream() { }

    /** Keeps the stream open for up to maxMs (0 = until the server or the network closes it). Returns when it ends. */
    public static void run(String base, String topic, String since, int maxMs, Handler handler) throws Exception {
        String url = base + "/" + topic + "/json?since=" + (since == null || since.isEmpty() ? "1m" : since);
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(maxMs > 0 ? maxMs : 0);
        c.setRequestMethod("GET");
        c.setUseCaches(false);
        c.setRequestProperty("Accept", "application/x-ndjson");
        try {
            int code = c.getResponseCode();
            if (code != 200) throw new Exception("ntfy HTTP " + code);
            InputStream in = c.getInputStream();
            BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8));
            String line;
            while (handler.keepGoing() && (line = r.readLine()) != null) {
                line = line.trim();
                if (line.isEmpty() || line.charAt(0) != '{') continue;
                String id = Json.str(line, "id");
                String ev = Json.str(line, "event");
                String msg = Json.str(line, "message");
                if (id == null || id.isEmpty()) continue;
                if ("keepalive".equals(ev) || "open".equals(ev)) continue;
                Ntfy.Message m = new Ntfy.Message();
                m.id = id;
                m.event = ev == null ? "" : ev;
                m.message = msg == null ? "" : msg;
                handler.onMessage(m);
            }
            try { r.close(); } catch (Exception ignored) { }
        } finally {
            c.disconnect();
        }
    }
}
