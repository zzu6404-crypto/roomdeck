package de.roomdeck.bridge;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Samsung Tizen remote protocol: key names, message formats and app ids.
 *
 * Reverse engineered from public sources (see docs/BRIDGE.md):
 *  - couch-tv bridge/samsung.py (the Couch TV project this app belongs to)
 *  - zapper docs/research/tv-remote-protocols.md
 *  - pkapteijn/samsungtv-rc
 */
public final class TvProtocol {
    public static final String APP_NAME = "RoomDeck Bridge";
    /** Tizen application id of RoomDeck TV (see tv/config.xml). */
    public static final String TV_APP_ID = "RoomDeckTV.Home";

    private static final Map<String, String> KEYS = new LinkedHashMap<>();
    static {
        add("up", "KEY_UP"); add("hoch", "KEY_UP");
        add("down", "KEY_DOWN"); add("runter", "KEY_DOWN");
        add("left", "KEY_LEFT"); add("links", "KEY_LEFT");
        add("right", "KEY_RIGHT"); add("rechts", "KEY_RIGHT");
        add("ok", "KEY_ENTER"); add("enter", "KEY_ENTER"); add("select", "KEY_ENTER");
        add("back", "KEY_RETURN"); add("zurueck", "KEY_RETURN"); add("zurück", "KEY_RETURN"); add("return", "KEY_RETURN");
        add("home", "KEY_HOME"); add("smart_hub", "KEY_HOME");
        add("play", "KEY_PLAY"); add("pause", "KEY_PAUSE"); add("play_pause", "KEY_PLAY"); add("stop", "KEY_STOP");
        add("rewind", "KEY_REWIND"); add("previous", "KEY_REWIND");
        add("fast_forward", "KEY_FF"); add("forward", "KEY_FF"); add("next", "KEY_FF");
        add("volup", "KEY_VOLUP"); add("lauter", "KEY_VOLUP"); add("volume_up", "KEY_VOLUP"); add("vol_up", "KEY_VOLUP");
        add("voldown", "KEY_VOLDOWN"); add("leiser", "KEY_VOLDOWN"); add("volume_down", "KEY_VOLDOWN"); add("vol_down", "KEY_VOLDOWN");
        add("mute", "KEY_MUTE"); add("stumm", "KEY_MUTE");
        add("power", "KEY_POWER");
        add("menu", "KEY_MENU"); add("einstellungen", "KEY_MENU"); add("settings", "KEY_MENU"); add("tools", "KEY_TOOLS");
        add("pmode", "KEY_PMODE"); add("picture_mode", "KEY_PMODE"); add("bildmodus", "KEY_PMODE");
        add("psize", "KEY_PICTURE_SIZE"); add("picture_size", "KEY_PICTURE_SIZE"); add("bildformat", "KEY_PICTURE_SIZE");
        add("ambient", "KEY_AMBIENT"); add("art_mode", "KEY_AMBIENT"); add("artmode", "KEY_AMBIENT"); add("art mode", "KEY_AMBIENT"); add("art", "KEY_AMBIENT");
        add("caption", "KEY_CAPTION"); add("subtitle", "KEY_CAPTION"); add("untertitel", "KEY_CAPTION");
        add("source", "KEY_SOURCE"); add("quelle", "KEY_SOURCE"); add("input", "KEY_SOURCE");
        add("exit", "KEY_EXIT"); add("info", "KEY_INFO"); add("guide", "KEY_GUIDE");
        add("chup", "KEY_CHUP"); add("channel_up", "KEY_CHUP");
        add("chdown", "KEY_CHDOWN"); add("channel_down", "KEY_CHDOWN");
        add("ch_list", "KEY_CH_LIST"); add("channel_list", "KEY_CH_LIST");
        add("red", "KEY_RED"); add("rot", "KEY_RED");
        add("green", "KEY_GREEN"); add("gruen", "KEY_GREEN"); add("grün", "KEY_GREEN");
        add("yellow", "KEY_YELLOW"); add("gelb", "KEY_YELLOW");
        add("blue", "KEY_CYAN"); add("blau", "KEY_CYAN");
        for (int n = 0; n <= 9; n++) add(String.valueOf(n), "KEY_" + n);
    }

    /** Known Tizen app ids. Taken from couch-tv bridge/apps.py (tested on real TVs). */
    private static final Map<String, String[]> APPS = new LinkedHashMap<>();
    static {
        APPS.put("youtube", new String[]{"111299001912"});
        APPS.put("netflix", new String[]{"3201907018807", "11101200001"});
        APPS.put("prime", new String[]{"3201910019365", "3201512006785"});
        APPS.put("prime video", new String[]{"3201910019365", "3201512006785"});
        APPS.put("primevideo", new String[]{"3201910019365", "3201512006785"});
        APPS.put("amazon", new String[]{"3201910019365", "3201512006785"});
        APPS.put("disney", new String[]{"3201901017640"});
        APPS.put("disney+", new String[]{"3201901017640"});
        APPS.put("disneyplus", new String[]{"3201901017640"});
        APPS.put("apple tv", new String[]{"3201807016597"});
        APPS.put("appletv", new String[]{"3201807016597"});
        APPS.put("browser", new String[]{"org.tizen.browser"});
        APPS.put("internet", new String[]{"org.tizen.browser"});
        APPS.put("roomdeck", new String[]{TV_APP_ID});
        APPS.put("roomdeck tv", new String[]{TV_APP_ID});
        APPS.put("roomdecktv", new String[]{TV_APP_ID});
    }

    private TvProtocol() { }

    private static void add(String name, String code) {
        KEYS.put(name, code);
    }

    /** Friendly key name (also German words and raw KEY_ names) to Samsung key code, or null. */
    public static String keyCode(String name) {
        if (name == null) return null;
        String k = name.trim();
        if (k.isEmpty()) return null;
        String low = k.toLowerCase(Locale.ROOT);
        String hit = KEYS.get(low);
        if (hit != null) return hit;
        String up = k.toUpperCase(Locale.ROOT);
        return up.matches("KEY_[A-Z0-9_]{1,30}") ? up : null;
    }

    /** Tizen ids to try for an app name (or a raw id such as an app id or package name). */
    public static List<String> appIds(String name) {
        List<String> out = new ArrayList<>();
        if (name == null) return out;
        String k = name.trim();
        String low = k.toLowerCase(Locale.ROOT);
        String[] known = APPS.get(low);
        if (known != null) for (String id : known) out.add(id);
        if (out.isEmpty() && k.matches("[A-Za-z0-9_.]{4,80}")) out.add(k);
        return out;
    }

    public static String keyMessage(String code) {
        return "{\"method\":\"ms.remote.control\",\"params\":{\"Cmd\":\"Click\",\"DataOfCmd\":\""
                + Json.esc(code) + "\",\"Option\":\"false\",\"TypeOfRemote\":\"SendRemoteKey\"}}";
    }

    public static String textMessage(String text) {
        String b64 = Base64.getEncoder().encodeToString(text.getBytes(StandardCharsets.UTF_8));
        return "{\"method\":\"ms.remote.control\",\"params\":{\"Cmd\":\"" + b64
                + "\",\"DataOfCmd\":\"base64\",\"TypeOfRemote\":\"SendInputString\"}}";
    }

    public static String textEndMessage() {
        return "{\"method\":\"ms.remote.control\",\"params\":{\"TypeOfRemote\":\"SendInputEnd\"}}";
    }

    /** On-screen mouse pointer on TVs that support it (Tizen "VirtualMouse"). x, y in TV pixels. */
    public static String mouseMoveMessage(int x, int y) {
        return "{\"method\":\"ms.remote.control\",\"params\":{\"Cmd\":\"Move\",\"Position\":{\"x\":" + x + ",\"y\":" + y
                + ",\"Time\":\"0\"},\"TypeOfRemote\":\"ProcessMouseDevice\"}}";
    }

    /** Left mouse click; x < 0 sends the click without a position. */
    public static String mouseClickMessage(int x, int y) {
        String pos = x >= 0 && y >= 0 ? ",\"Position\":{\"x\":" + x + ",\"y\":" + y + ",\"Time\":\"0\"}" : "";
        return "{\"method\":\"ms.remote.control\",\"params\":{\"Cmd\":\"LeftClick\"" + pos
                + ",\"TypeOfRemote\":\"ProcessMouseDevice\"}}";
    }

    /**
     * Mouse event for the phone's own mouse (TvMouse): "move x y" (TV pixels), "click", "scroll dy" (dy to the
     * right, negative = left) or null for anything else.
     */
    public static String mouseEventMessage(String event) {
        if (event == null) return null;
        String e = event.trim();
        if (e.equals("click")) return mouseClickMessage(-1, -1);
        String[] p = e.split("[\\s,]+");
        if (p.length == 3 && p[0].equals("move")) {
            try {
                return mouseMoveMessage(Integer.parseInt(p[1]), Integer.parseInt(p[2]));
            } catch (NumberFormatException ex) {
                return null;
            }
        }
        if (p.length == 2 && p[0].equals("scroll")) {
            try {
                return mouseWheelMessage(Integer.parseInt(p[1]));
            } catch (NumberFormatException ex) {
                return null;
            }
        }
        return null;
    }

    /** Mouse wheel on the TV. Positive = to the right, negative = to the left. */
    public static String mouseWheelMessage(int dy) {
        return "{\"method\":\"ms.remote.control\",\"params\":{\"Cmd\":\"" + (dy >= 0 ? "Right" : "Left")
                + "\",\"Position\":{\"x\":0,\"y\":0,\"Time\":\"0\"},\"TypeOfRemote\":\"ProcessMouseDevice\"}}";
    }

    public static String launchMessage(String appId) {
        return "{\"method\":\"ms.channel.emit\",\"params\":{\"event\":\"ed.apps.launch\",\"to\":\"host\",\"data\":{\"appId\":\""
                + Json.esc(appId) + "\",\"action_type\":\"DEEP_LINK\",\"metaTag\":\"\"}}}";
    }

    /** Asks the TV to send its installed app list on the remote channel (older Tizen sets answer). */
    public static String appsListMessage() {
        return "{\"method\":\"ms.channel.emit\",\"params\":{\"event\":\"ed.installedApp.get\",\"to\":\"host\"}}";
    }

    /** Path + query of the remote channel. The name is base64, then URL encoded. */
    public static String remotePath(String appName, String token) {
        String b64 = Base64.getEncoder().encodeToString(appName.getBytes(StandardCharsets.UTF_8));
        String q = "/api/v2/channels/samsung.remote.control?name=" + urlEnc(b64);
        if (token != null && !token.isEmpty()) q += "&token=" + urlEnc(token);
        return q;
    }

    private static String urlEnc(String s) {
        try {
            return URLEncoder.encode(s, "UTF-8").replace("+", "%20");
        } catch (Exception e) {
            return s;
        }
    }
}
