package de.roomdeck.bridge;

import android.content.Context;
import android.content.SharedPreferences;

import java.io.File;
import java.io.FileOutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.Enumeration;

/**
 * State of RoomDeck Studio: pairing code for the TV app, the design JSON and the image folder
 * that LanServer offers to RoomDeck TV in the same WLAN.
 */
public final class StudioStore {
    private static SharedPreferences prefs;
    private static File imageDir;

    public static volatile boolean sending = false;
    public static volatile String sendMsg = "";
    public static volatile String ps5Msg = "";
    public static volatile String tvAppsJson = "";
    public static volatile String tvAppsMsg = "";
    public static volatile boolean tvAppsBusy = false;

    private StudioStore() { }

    public static synchronized void load(Context ctx) {
        if (prefs != null) return;
        Context app = ctx.getApplicationContext();
        prefs = app.getSharedPreferences("studio", Context.MODE_PRIVATE);
        imageDir = new File(app.getFilesDir(), "studio");
        if (!imageDir.exists()) imageDir.mkdirs();
    }

    public static boolean ready() {
        return prefs != null && imageDir != null;
    }

    /** Code shown on the TV app (lowercase letters and digits, 4-10 chars). */
    public static String tvCode() {
        return prefs == null ? "" : prefs.getString("tvCode", "");
    }

    public static void saveTvCode(String code) {
        if (prefs != null) prefs.edit().putString("tvCode", code == null ? "" : code).apply();
    }

    public static String topic() {
        String c = tvCode();
        return c.isEmpty() ? "" : "rdtv-" + c;
    }

    public static String design() {
        return prefs == null ? "" : prefs.getString("design", "");
    }

    /* 5.3.0: saved looks – complete TV pictures (name + design JSON) kept on the phone. */
    public static String looks() {
        return prefs == null ? "[]" : prefs.getString("looks", "[]");
    }

    public static int looksActive() {
        return prefs == null ? -1 : prefs.getInt("looksActive", -1);
    }

    public static boolean saveLooks(String json, int active) {
        if (prefs == null || json == null || !json.startsWith("[") || json.length() > 300000) return false;
        prefs.edit().putString("looks", json).putInt("looksActive", active).apply();
        return true;
    }

    /** Saves the design JSON and deletes image files the design no longer references. */
    public static void saveDesign(String json) {
        if (prefs == null || json == null || json.length() > 60000 || !json.startsWith("{")) return;
        prefs.edit().putString("design", json).apply();
        pruneImages(json);
    }

    private static void pruneImages(String design) {
        File dir = imageDir;
        if (dir == null) return;
        File[] files = dir.listFiles();
        if (files == null) return;
        for (File f : files) {
            // Image names are unique (timestamped), so a file whose name is not in the design or a saved look is unused.
            if (!design.contains(f.getName()) && !looks().contains(f.getName())) {
                try { f.delete(); } catch (Exception ignored) { }
            }
        }
    }

    public static File imageDir() {
        return imageDir;
    }

    /** Plain file name only (never a path): lowercase letters, digits, dashes, .jpg or .png. */
    public static boolean validImageName(String name) {
        return name != null && name.matches("[a-z0-9][a-z0-9-]{1,40}\\.(jpg|png)");
    }

    public static File imageFile(String name) {
        if (imageDir == null || !validImageName(name)) return null;
        return new File(imageDir, name);
    }

    public static boolean saveImage(String name, byte[] data) {
        File f = imageFile(name);
        if (f == null || data == null || data.length == 0 || data.length > 2500000) return false;
        FileOutputStream o = null;
        try {
            if (imageDir != null && !imageDir.exists()) imageDir.mkdirs();
            o = new FileOutputStream(f);
            o.write(data);
            o.flush();
            return true;
        } catch (Exception e) {
            return false;
        } finally {
            if (o != null) try { o.close(); } catch (Exception ignored) { }
        }
    }

    /** IPv4 address of this phone in the WLAN (WLAN interface preferred), or "" when offline. */
    public static String wifiIp() {
        try {
            Enumeration<NetworkInterface> nis = NetworkInterface.getNetworkInterfaces();
            String best = "";
            while (nis != null && nis.hasMoreElements()) {
                NetworkInterface ni = nis.nextElement();
                boolean up;
                try { up = ni.isUp() && !ni.isLoopback(); } catch (Exception e) { up = false; }
                if (!up) continue;
                String name = ni.getName() == null ? "" : ni.getName().toLowerCase();
                Enumeration<InetAddress> addrs = ni.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress a = addrs.nextElement();
                    if (!(a instanceof Inet4Address) || a.isLoopbackAddress() || !a.isSiteLocalAddress()) continue;
                    String ip = a.getHostAddress();
                    if (name.startsWith("wlan") || name.startsWith("wl")) return ip;
                    if (best.isEmpty()) best = ip;
                }
            }
            return best;
        } catch (Exception e) {
            return "";
        }
    }
}
