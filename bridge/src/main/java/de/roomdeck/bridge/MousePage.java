package de.roomdeck.bridge;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/**
 * The mouse page, read from the APK asset www/mouse.html.
 * Read with plain Java (not WebViewClient) so it works on every Android version
 * and a broken asset shows a clear message in the app instead of a blank screen.
 */
final class MousePage {
    private MousePage() { }

    static String read(InputStream in) {
        try {
            if (in == null) return fallback("Die Maus-Seite fehlt in der App.");
            ByteArrayOutputStream b = new ByteArrayOutputStream(16384);
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
            in.close();
            String html = new String(b.toByteArray(), StandardCharsets.UTF_8);
            return html.contains("AndroidPad") ? html : fallback("Die Maus-Seite ist unvollständig.");
        } catch (Exception e) {
            return fallback("Die Maus-Seite konnte nicht gelesen werden: " + TvLink.shortErr(e));
        }
    }

    static String fallback(String msg) {
        return "<!doctype html><html lang='de'><meta charset='utf-8'>"
                + "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                + "<body style='margin:0;padding:40px 24px;font-family:sans-serif;background:#0D1811;color:#FBFAF7;text-align:center'>"
                + "<h1 style='font-size:22px;margin:0 0 10px'>Maus konnte nicht laden</h1>"
                + "<p style='color:#B9C4BE;line-height:1.5;margin:0 0 22px'>" + msg.replace("<", "&lt;") + "</p>"
                + "<p style='color:#B9C4BE;line-height:1.5'>Bitte die App schließen und neu öffnen. Klappt es dann nicht, die Bridge neu installieren.</p>"
                + "</body></html>";
    }
}
