package de.roomdeck.bridge;

import android.content.Context;
import android.content.SharedPreferences;

import java.security.SecureRandom;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/** State shared by the activity and the foreground service, saved in SharedPreferences. */
public final class BridgeState {
    public static final int WS_OFF = 0;
    public static final int WS_CONNECTING = 1;
    public static final int WS_WAITING = 2;
    public static final int WS_CONNECTED = 3;
    public static final int WS_ERROR = 4;

    private static final Object LOCK = new Object();
    private static SharedPreferences prefs;

    public static volatile String code = "";
    public static volatile String tvIp = "";
    public static volatile String tvName = "";
    public static volatile String tvModel = "";
    public static volatile String tvMac = "";
    public static volatile String power = "";
    public static volatile int ws = WS_OFF;
    public static volatile String wsDetail = "";
    public static volatile boolean discovering = false;
    public static volatile String foundJson = "[]";
    public static volatile long lastSeq = 0;
    public static volatile String relaySince = "";
    public static volatile boolean relayOk = false;
    public static volatile String relayMode = "";
    public static volatile String relayDetail = "";
    public static volatile boolean cameraOn = false;
    public static volatile String cameraMsg = "";
    public static volatile String selftest = "";
    public static volatile boolean testing = false;
    public static final List<String> LOG = new ArrayList<>();

    private BridgeState() { }

    public static synchronized void load(Context ctx) {
        if (prefs != null) return;
        prefs = ctx.getApplicationContext().getSharedPreferences("bridge", Context.MODE_PRIVATE);
        code = prefs.getString("code", "");
        if (code.isEmpty()) {
            code = newCode();
            prefs.edit().putString("code", code).putLong("lastSeq", 0).putString("relaySince", "").apply();
        }
        tvIp = prefs.getString("tvIp", "");
        tvName = prefs.getString("tvName", "");
        tvModel = prefs.getString("tvModel", "");
        tvMac = prefs.getString("tvMac", "");
        lastSeq = prefs.getLong("lastSeq", 0);
        relaySince = prefs.getString("relaySince", "");
    }

    public static void saveTv() {
        if (prefs == null) return;
        prefs.edit().putString("tvIp", tvIp).putString("tvName", tvName)
                .putString("tvModel", tvModel).putString("tvMac", tvMac).apply();
    }

    public static void saveSeq(long seq) {
        lastSeq = seq;
        if (prefs != null) prefs.edit().putLong("lastSeq", seq).apply();
    }

    public static void saveSince(String since) {
        relaySince = since;
        if (prefs != null) prefs.edit().putString("relaySince", since).apply();
    }

    public static String token(String ip) {
        if (prefs == null || ip == null) return "";
        return prefs.getString("token_" + ip, "");
    }

    public static void saveToken(String ip, String token) {
        if (prefs == null || ip == null || token == null || token.isEmpty()) return;
        prefs.edit().putString("token_" + ip, token).apply();
    }

    public static String topic() {
        return "rdb-" + code;
    }

    /** TV IP saved by the chat app; the mouse page reads it directly (it runs without the service). */
    public static String loadIp(Context ctx) {
        SharedPreferences p = ctx.getApplicationContext().getSharedPreferences("bridge", Context.MODE_PRIVATE);
        return p.getString("tvIp", "");
    }

    /** Chat topic saved by the chat app ("rdb-" + code). */
    public static String loadTopic(Context ctx) {
        SharedPreferences p = ctx.getApplicationContext().getSharedPreferences("bridge", Context.MODE_PRIVATE);
        String c = p.getString("code", "");
        return c.isEmpty() ? "" : "rdb-" + c;
    }

    /** Name the app joins the chat channel with. */
    public static String deviceName() {
        return "RoomDeck";
    }

    /** New random chat code: no 0/o, 1/l/i mix-ups. */
    public static String newCode() {
        String alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
        SecureRandom r = new SecureRandom();
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < 10; i++) b.append(alphabet.charAt(r.nextInt(alphabet.length())));
        return b.toString();
    }

    /** Fresh code: old chat commands must never replay on the new topic. */
    public static void resetCode() {
        code = newCode();
        lastSeq = 0;
        relaySince = "";
        relayOk = false;
        if (prefs != null) {
            prefs.edit().putString("code", code).putLong("lastSeq", 0).putString("relaySince", "").apply();
        }
        addLog("Neuer Chat-Code erzeugt");
    }

    public static void addLog(String text) {
        if (text == null) return;
        String line = new SimpleDateFormat("HH:mm:ss", Locale.GERMANY).format(new Date()) + "  " + text;
        synchronized (LOCK) {
            LOG.add(0, line);
            while (LOG.size() > 8) LOG.remove(LOG.size() - 1);
        }
    }

    public static String logJson() {
        StringBuilder b = new StringBuilder("[");
        synchronized (LOCK) {
            boolean firstItem = true;
            for (String s : LOG) {
                if (!firstItem) b.append(",");
                b.append("\"").append(Json.esc(s)).append("\"");
                firstItem = false;
            }
        }
        return b.append("]").toString();
    }
}
