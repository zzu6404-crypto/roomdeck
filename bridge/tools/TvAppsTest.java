import de.roomdeck.bridge.TvApps;
import de.roomdeck.bridge.TvProtocol;

/**
 * Desktop JVM test for TvApps (installed-app list from the TV's ed.installedApp.get event)
 * and the new TV-setting keys in TvProtocol. Pure Java, no Android imports.
 */
public final class TvAppsTest {
    private static int failed = 0;

    private static void check(String name, boolean ok) {
        check(name, ok, "");
    }

    private static void check(String name, boolean ok, String detail) {
        System.out.println((ok ? "PASS " : "FAIL ") + name + (ok || detail == null || detail.isEmpty() ? "" : "  [" + detail + "]"));
        if (!ok) failed++;
    }

    public static void main(String[] args) {
        // (a) simple answer: data object with inner data array
        String simple = "{\"data\":{\"data\":[{\"appId\":\"111299001912\",\"app_type\":2,\"icon\":\"/opt/x.png\",\"name\":\"YouTube\"},"
                + "{\"appId\":\"3201907018807\",\"name\":\"Netflix\"},{\"appId\":\"org.tizen.browser\",\"name\":\"Internet\"}],\"from\":\"host\"},"
                + "\"event\":\"ed.installedApp.get\",\"from\":\"host\"}";
        String a = TvApps.parseInstalledApps(simple);
        check("simple list has 3 apps", TvApps.count(a) == 3);
        check("simple list keeps YouTube id", a.contains("\"id\":\"111299001912\",\"name\":\"YouTube\""));
        check("simple list keeps Netflix id", a.contains("\"id\":\"3201907018807\",\"name\":\"Netflix\""));
        check("simple list keeps browser id", a.contains("\"id\":\"org.tizen.browser\",\"name\":\"Internet\""));
        check("simple list is a JSON array", a.startsWith("[{") && a.endsWith("}]"));
        check("simple list keeps TV order", a.indexOf("YouTube") < a.indexOf("Netflix") && a.indexOf("Netflix") < a.indexOf("Internet"));

        // (b) double-encoded: data is a JSON string that holds the object with the array
        String doubled = "{\"event\":\"ed.installedApp.get\",\"data\":\"{\\\"data\\\":[{\\\"appId\\\":\\\"3201901017640\\\",\\\"name\\\":\\\"Disney+\\\"},"
                + "{\\\"appId\\\":\\\"3201910019365\\\",\\\"name\\\":\\\"Prime Video\\\"}]}\"}";
        String b = TvApps.parseInstalledApps(doubled);
        check("double-encoded list has 2 apps", TvApps.count(b) == 2, b);
        check("double-encoded keeps Disney+", b.contains("\"id\":\"3201901017640\",\"name\":\"Disney+\""), b);
        check("double-encoded keeps Prime Video", b.contains("\"id\":\"3201910019365\",\"name\":\"Prime Video\""), b);

        // (b2) data is a JSON string holding a bare array
        String bare = "{\"event\":\"ed.installedApp.get\",\"data\":\"[{\\\"appId\\\":\\\"3201807016597\\\",\\\"name\\\":\\\"Apple TV\\\"}]\"}";
        check("string-wrapped array parsed", "3201807016597".equals(idAt(TvApps.parseInstalledApps(bare), 0)), TvApps.parseInstalledApps(bare));

        // (c) junk / other events -> ""
        check("no event -> empty", TvApps.parseInstalledApps("{\"event\":\"ms.channel.connect\"}").isEmpty());
        check("empty message -> empty", TvApps.parseInstalledApps("").isEmpty());
        check("null -> empty", TvApps.parseInstalledApps(null).isEmpty());
        check("garbage with event name -> empty", TvApps.parseInstalledApps("ed.installedApp.get kaputt").isEmpty());
        check("event without data -> empty", TvApps.parseInstalledApps("{\"event\":\"ed.installedApp.get\",\"data\":{}}").isEmpty());
        check("event with empty array -> empty", TvApps.parseInstalledApps("{\"event\":\"ed.installedApp.get\",\"data\":{\"data\":[]}}").isEmpty());

        // (d) duplicates and invalid entries are skipped
        String dirty = "{\"event\":\"ed.installedApp.get\",\"data\":{\"data\":["
                + "{\"appId\":\"111299001912\",\"name\":\"YouTube\"},"
                + "{\"appId\":\"111299001912\",\"name\":\"YouTube doppelt\"},"
                + "{\"appId\":\"x\",\"name\":\"Zu kurz\"},"
                + "{\"appId\":\"3201907018807\",\"name\":\"   \"},"
                + "{\"appId\":\"3201907018807\"},"
                + "{\"name\":\"Ohne ID\"},"
                + "{\"appId\":\"mit leerzeichen\",\"name\":\"Ungültig\"},"
                + "{\"appId\":\"3201612017890\",\"name\":\"  Disney+   DE  \"}"
                + "]}}";
        String d = TvApps.parseInstalledApps(dirty);
        check("dirty list keeps 2 valid apps", TvApps.count(d) == 2, d);
        check("dirty list dedupes + trims name", d.contains("\"id\":\"3201612017890\",\"name\":\"Disney+ DE\""), d);
        check("dirty list drops invalid id", !d.contains("Zu kurz") && !d.contains("Ungültig") && !d.contains("Ohne ID"));

        // (e) escapes in name: quotes, backslash, unicode
        String bs = String.valueOf((char) 92);
        String esc = "{\"event\":\"ed.installedApp.get\",\"data\":{\"data\":[{\"appId\":\"1234567890\",\"name\":\"Mein \\\"TV\\\" " + bs + "u00fcber" + bs + bs + "Test\"}]}}";
        String e = TvApps.parseInstalledApps(esc);
        check("escaped name decoded and re-escaped", e.contains("\"name\":\"Mein \\\"TV\\\" über\\\\Test\""), e);
        String ctrl = "{\"event\":\"ed.installedApp.get\",\"data\":{\"data\":[{\"appId\":\"1234567890\",\"name\":\"Fern" + bs + "u0007seher" + bs + "nApp\"}]}}";
        check("control chars removed from name", TvApps.parseInstalledApps(ctrl).contains("\"name\":\"Fernseher App\""), TvApps.parseInstalledApps(ctrl));

        // (f) count + cap
        check("count empty is 0", TvApps.count("") == 0 && TvApps.count(null) == 0);
        StringBuilder many = new StringBuilder("{\"event\":\"ed.installedApp.get\",\"data\":{\"data\":[");
        for (int i = 0; i < 120; i++) {
            if (i > 0) many.append(',');
            many.append("{\"appId\":\"3201606009").append(String.format("%03d", i)).append("\",\"name\":\"App ").append(i).append("\"}");
        }
        many.append("]}}");
        String capped = TvApps.parseInstalledApps(many.toString());
        check("list capped at 80 apps", TvApps.count(capped) == 80, String.valueOf(TvApps.count(capped)));

        // (g) new TV-setting keys + app-list request message
        check("bildmodus -> KEY_PMODE", "KEY_PMODE".equals(TvProtocol.keyCode("bildmodus")));
        check("pmode -> KEY_PMODE", "KEY_PMODE".equals(TvProtocol.keyCode("pmode")));
        check("bildformat -> KEY_PICTURE_SIZE", "KEY_PICTURE_SIZE".equals(TvProtocol.keyCode("bildformat")));
        check("psize -> KEY_PICTURE_SIZE", "KEY_PICTURE_SIZE".equals(TvProtocol.keyCode("psize")));
        check("art mode -> KEY_AMBIENT", "KEY_AMBIENT".equals(TvProtocol.keyCode("art mode")));
        check("untertitel -> KEY_CAPTION", "KEY_CAPTION".equals(TvProtocol.keyCode("untertitel")));
        check("tools -> KEY_TOOLS", "KEY_TOOLS".equals(TvProtocol.keyCode("tools")));
        check("raw KEY_PMODE still works", "KEY_PMODE".equals(TvProtocol.keyCode("KEY_PMODE")));
        check("apps list message", TvProtocol.appsListMessage().equals(
                "{\"method\":\"ms.channel.emit\",\"params\":{\"event\":\"ed.installedApp.get\",\"to\":\"host\"}}"), TvProtocol.appsListMessage());

        System.out.println(failed == 0 ? "ALL OK" : ("FAILED " + failed));
        System.exit(failed == 0 ? 0 : 1);
    }

    /** Value of the id field of the n-th object in a parsed list (very small helper for the test). */
    private static String idAt(String json, int n) {
        int from = 0;
        for (int i = 0; i <= n; i++) {
            int k = json.indexOf("\"id\":\"", from);
            if (k < 0) return null;
            int start = k + 6;
            int end = json.indexOf('"', start);
            if (i == n) return end < 0 ? null : json.substring(start, end);
            from = end;
        }
        return null;
    }
}
