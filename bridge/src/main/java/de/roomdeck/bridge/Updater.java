package de.roomdeck.bridge;

import android.app.Activity;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * RoomDeck Studio 5.4.0: in-app update from the public GitHub releases of the project.
 * The app asks GitHub for the latest release, looks for an asset named
 * "RoomDeck-Studio-&lt;version&gt;.apk", compares the version with its own and offers the update.
 * On OK it downloads the APK into the app cache and opens the Android installer
 * (through UpdateFileProvider, because Android 7+ forbids file:// URIs).
 */
public final class Updater {
    public static final String REPO = "zzu6404-crypto/roomdeck";
    public static final String LATEST_API = "https://api.github.com/repos/" + REPO + "/releases/latest";
    private static final String ASSET_PREFIX = "RoomDeck-Studio-";
    private static final String MIME = "application/vnd.android.package-archive";

    /** idle | checking | none | available | downloading | permission | ready | installing | error */
    public static volatile String state = "idle";
    public static volatile String version = "";
    public static volatile String url = "";
    public static volatile String msg = "";
    public static volatile int progress = -1;
    private static volatile boolean busy = false;
    private static volatile File apkFile = null;

    private Updater() { }

    public static String statusJson() {
        return "{\"state\":\"" + Json.esc(state) + "\",\"version\":\"" + Json.esc(version)
                + "\",\"url\":\"" + Json.esc(url) + "\",\"msg\":\"" + Json.esc(msg)
                + "\",\"progress\":" + progress + "}";
    }

    /** Starts a background check against GitHub; the JS side polls getUpdate(). */
    public static void check(final Context ctx, final String current) {
        if (busy) return;
        busy = true;
        state = "checking";
        msg = "";
        progress = -1;
        final String cur = current == null ? "" : current;
        new Thread(new Runnable() {
            public void run() {
                try {
                    String body = getText(LATEST_API, 512 * 1024);
                    String[] r = evaluate(body, cur);
                    state = r[0];
                    version = r[1];
                    url = r[2];
                    msg = "available".equals(r[0]) ? "Version " + r[1] + " ist da." : "";
                } catch (Exception e) {
                    state = "error";
                    msg = "Update-Suche fehlgeschlagen. Internet am Handy prüfen und nochmal versuchen.";
                } finally {
                    busy = false;
                }
            }
        }, "Studio-update-check").start();
    }

    /** Downloads the APK (if needed) and opens the Android installer. Called from the UI thread. */
    public static void apply(final Activity act) {
        if (act == null) return;
        final String st = state;
        if ("downloading".equals(st)) return;
        if ("permission".equals(st) || "ready".equals(st) || "installing".equals(st)) {
            if (apkFile == null || !apkFile.isFile()) {
                state = "error";
                msg = "Die Update-Datei fehlt. Bitte nochmal nach Update suchen.";
                return;
            }
            install(act);
            return;
        }
        if (!"available".equals(st) || url.isEmpty() || !url.startsWith("https://")) return;
        state = "downloading";
        progress = 0;
        msg = "";
        final String dlUrl = url;
        final String v = version;
        new Thread(new Runnable() {
            public void run() {
                try {
                    File dir = new File(act.getCacheDir(), "update");
                    if (!dir.exists()) dir.mkdirs();
                    File[] old = dir.listFiles();
                    if (old != null) for (File f : old) f.delete();
                    File out = new File(dir, "RoomDeck-Studio-" + v + ".apk");
                    download(dlUrl, out);
                    if (!looksLikeApk(out)) {
                        out.delete();
                        state = "error";
                        msg = "Die heruntergeladene Datei ist kein gültiges Update.";
                        return;
                    }
                    apkFile = out;
                    progress = 100;
                    state = "ready";
                    act.runOnUiThread(new Runnable() {
                        public void run() { install(act); }
                    });
                } catch (Exception e) {
                    state = "error";
                    msg = "Update konnte nicht geladen werden. Verbindung prüfen und nochmal versuchen.";
                }
            }
        }, "Studio-update-download").start();
    }

    /** Opens the APK with the Android installer; asks for the "install unknown apps" allowance first. */
    private static void install(Activity act) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    && !act.getPackageManager().canRequestPackageInstalls()) {
                state = "permission";
                msg = "Erlaube Studio, die neue Version zu installieren, und tippe dann nochmal auf „Weiter“.";
                Intent s = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + act.getPackageName()));
                s.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                act.startActivity(s);
                return;
            }
        } catch (Exception ignored) { }
        try {
            Uri uri = Uri.parse("content://" + UpdateFileProvider.AUTHORITY + "/" + apkFile.getName());
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, MIME);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            i.setClipData(ClipData.newRawUri("apk", uri));
            act.startActivity(i);
            state = "installing";
            msg = "Bestätige die Installation im nächsten Fenster.";
        } catch (Exception e) {
            state = "error";
            msg = "Der Installer ließ sich nicht öffnen. Bitte nochmal versuchen.";
        }
    }

    // ------------------------------------------------------------------ helpers

    /**
     * Reads the JSON of the GitHub "latest release" and picks the newest Studio APK.
     * Returns { state, version, downloadUrl } with state "available" or "none".
     * Package-private and free of Android classes so it can be tested on a plain JVM.
     */
    public static String[] evaluate(String body, String current) throws Exception {
        JSONObject root = new JSONObject(body);
        JSONArray assets = root.optJSONArray("assets");
        String bestV = "";
        String bestUrl = "";
        for (int i = 0; assets != null && i < assets.length(); i++) {
            JSONObject a = assets.optJSONObject(i);
            if (a == null) continue;
            String name = a.optString("name", "");
            if (!name.startsWith(ASSET_PREFIX) || !name.endsWith(".apk")) continue;
            String v = name.substring(ASSET_PREFIX.length(), name.length() - 4);
            if (!validVersion(v)) continue;
            if (bestV.isEmpty() || compareVersions(v, bestV) > 0) {
                bestV = v;
                bestUrl = a.optString("browser_download_url", "");
            }
        }
        boolean avail = !bestV.isEmpty() && !bestUrl.isEmpty() && compareVersions(bestV, current) > 0;
        return new String[] { avail ? "available" : "none", bestV, bestUrl };
    }

    static boolean validVersion(String v) {
        return v != null && v.matches("\\d{1,3}(\\.\\d{1,3}){1,3}");
    }

    /** Numeric version compare: 5.10.0 &gt; 5.9.1; non-numeric parts count as 0. */
    static int compareVersions(String a, String b) {
        String[] pa = (a == null ? "" : a).split("\\.");
        String[] pb = (b == null ? "" : b).split("\\.");
        int n = Math.max(pa.length, pb.length);
        for (int i = 0; i < n; i++) {
            int x = part(pa, i);
            int y = part(pb, i);
            if (x != y) return x < y ? -1 : 1;
        }
        return 0;
    }

    private static int part(String[] p, int i) {
        if (i >= p.length) return 0;
        try { return Integer.parseInt(p[i].trim()); } catch (Exception e) { return 0; }
    }

    private static String getText(String address, int maxBytes) throws Exception {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(address).openConnection();
            c.setConnectTimeout(10000);
            c.setReadTimeout(15000);
            c.setRequestProperty("User-Agent", "RoomDeck-Studio");
            c.setRequestProperty("Accept", "application/vnd.github+json");
            int code = c.getResponseCode();
            if (code != 200) throw new Exception("HTTP " + code);
            InputStream in = c.getInputStream();
            try {
                java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int r;
                while ((r = in.read(buf)) > 0 && bo.size() < maxBytes) bo.write(buf, 0, r);
                return new String(bo.toByteArray(), "UTF-8");
            } finally {
                try { in.close(); } catch (Exception ignored) { }
            }
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private static void download(String address, File out) throws Exception {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(address).openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            c.setInstanceFollowRedirects(true);
            c.setRequestProperty("User-Agent", "RoomDeck-Studio");
            c.setRequestProperty("Accept", "application/octet-stream");
            int code = c.getResponseCode();
            if (code != 200) throw new Exception("HTTP " + code);
            long total = c.getContentLength();
            InputStream in = c.getInputStream();
            FileOutputStream fo = new FileOutputStream(out);
            try {
                byte[] buf = new byte[65536];
                long got = 0;
                int r;
                while ((r = in.read(buf)) > 0) {
                    fo.write(buf, 0, r);
                    got += r;
                    if (total > 0) progress = (int) Math.min(99, got * 100 / total);
                }
                fo.flush();
            } finally {
                try { fo.close(); } catch (Exception ignored) { }
                try { in.close(); } catch (Exception ignored) { }
            }
        } finally {
            if (c != null) c.disconnect();
        }
    }

    /** A real APK is a ZIP file: first two bytes "PK". */
    private static boolean looksLikeApk(File f) {
        if (f == null || !f.isFile() || f.length() < 100 * 1024) return false;
        InputStream in = null;
        try {
            in = new java.io.FileInputStream(f);
            int a = in.read(), b = in.read();
            return a == 'P' && b == 'K';
        } catch (Exception e) {
            return false;
        } finally {
            if (in != null) try { in.close(); } catch (Exception ignored) { }
        }
    }
}
