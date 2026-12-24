package de.roomdeck.bridge;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * The chat link: ntfy.sh, a free public pub/sub service that needs no account.
 * The assistant publishes a command to https://ntfy.sh/rdb-&lt;code&gt;, the phone polls
 * the same topic and sends the matching key to the TV. Pure Java, testable on the JVM.
 */
public final class Ntfy {
    public static final String BASE = "https://ntfy.sh";

    public static final class Message {
        public String id = "";
        public String event = "";
        public String message = "";
        public long time;
    }

    private Ntfy() { }

    public static boolean publish(String base, String topic, String text) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(base + "/" + topic).openConnection();
            c.setConnectTimeout(5000);
            c.setReadTimeout(8000);
            c.setRequestMethod("POST");
            c.setDoOutput(true);
            byte[] b = text.getBytes(StandardCharsets.UTF_8);
            c.setRequestProperty("Content-Type", "text/plain; charset=utf-8");
            c.setFixedLengthStreamingMode(b.length);
            OutputStream o = c.getOutputStream();
            o.write(b);
            o.flush();
            o.close();
            int code = c.getResponseCode();
            try {
                InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
                if (in != null) SamsungRest.readAll(in);
            } catch (Exception ignored) { }
            return code >= 200 && code < 300;
        } catch (Exception e) {
            return false;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    /** Posts a JPEG to the topic as an attachment. Returns the public file URL, or "" on failure. */
    public static String publishImage(String base, String topic, byte[] jpg, String filename) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(base + "/" + topic).openConnection();
            c.setConnectTimeout(6000);
            c.setReadTimeout(15000);
            c.setRequestMethod("POST");
            c.setDoOutput(true);
            c.setRequestProperty("Content-Type", "image/jpeg");
            c.setRequestProperty("Filename", filename);
            c.setFixedLengthStreamingMode(jpg.length);
            OutputStream o = c.getOutputStream();
            o.write(jpg);
            o.flush();
            o.close();
            int code = c.getResponseCode();
            InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
            String body = in == null ? "" : SamsungRest.readAll(in);
            if (code >= 200 && code < 300) {
                String u = Json.str(body, "url");
                if (u != null && u.startsWith("http")) return u;
                if (u != null && u.startsWith("/")) return base + u;
            }
            return "";
        } catch (Exception e) {
            return "";
        } finally {
            if (c != null) c.disconnect();
        }
    }

    /**
     * ntfy "join" of a user code as an iOS app: the topic then accepts messages published with an Upgrade:iOS
     * header (same channel ntfy's own iOS app uses). Returns true when the server accepted the join.
     * mode: 0 = joined, 1 = already joined, 2 = not available, 3 = skipped (battery dialog shown).
     */
    public static boolean join(String base, String topic, String endpoint, String name, int mode) {
        if (mode == 3) return false;
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(base + "/v1/ios/verify").openConnection();
            c.setConnectTimeout(5000);
            c.setReadTimeout(8000);
            c.setRequestMethod("POST");
            c.setDoOutput(true);
            c.setRequestProperty("Content-Type", "application/json");
            String body = "{\"endpoint\":\"" + Json.esc(endpoint) + "\",\"name\":\"" + Json.esc(name == null ? "" : name) + "\"}";
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            c.setFixedLengthStreamingMode(bytes.length);
            OutputStream o = c.getOutputStream();
            o.write(bytes);
            o.flush();
            o.close();
            int code = c.getResponseCode();
            return code >= 200 && code < 300;
        } catch (Exception e) {
            return false;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    /** One poll: returns the new messages after "since" (a message id or unix seconds). */
    public static List<Message> poll(String base, String topic, String since, int timeoutMs) throws Exception {
        String q	= (since == null || since.isEmpty()) ? "1m" : since;
        HttpURLConnection c = (HttpURLConnection) new URL(base + "/" + topic + "/json?poll=1&since=" + q).openConnection();
        c.setConnectTimeout(timeoutMs);
        c.setReadTimeout(timeoutMs + 4000);
        c.setRequestMethod("GET");
        c.setUseCaches(false);
        try {
            int code = c.getResponseCode();
            if (code != 200) throw new Exception("ntfy HTTP " + code);
            String body = SamsungRest.readAll(c.getInputStream());
            List<Message> out = new ArrayList<>();
            for (String line : body.split("\n")) {
                line = line.trim();
                if (line.isEmpty() || line.charAt(0) != '{') continue;
                Message m = new Message();
                String id = Json.str(line, "id");
                String ev = Json.str(line, "event");
                String msg = Json.str(line, "message");
                m.id = id == null ? "" : id;
                m.event = ev == null ? "" : ev;
                m.message = msg == null ? "" : msg;
                m.time = Json.num(line, "time", 0);
                out.add(m);
            }
            return out;
        } finally {
            c.disconnect();
        }
    }
}
