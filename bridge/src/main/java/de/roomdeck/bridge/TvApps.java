package de.roomdeck.bridge;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Parses the installed-app list that (older) Samsung Tizen TVs send as an
 * "ed.installedApp.get" event on the remote channel. Pure Java, no Android imports,
 * so it is tested on the desktop JVM (bridge/tools/TvAppsTest.java).
 */
public final class TvApps {
    private TvApps() { }

    private static final int MAX_APPS = 80;
    private static final String ID_RE = "[A-Za-z0-9_.]{3,100}";

    /**
     * Returns a JSON array [{"id":"...","name":"..."}] from an ed.installedApp.get message,
     * or "" when the message holds no such list. Handles data as object, as array and as
     * a JSON string (double-encoded).
     */
    public static String parseInstalledApps(String message) {
        if (message == null || message.indexOf("ed.installedApp.get") < 0) return "";
        String inner = dataArray(message);
        if (inner == null) return "";
        List<String[]> out = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        int i = 0;
        while (i < inner.length() && out.size() < MAX_APPS) {
            int open = inner.indexOf('{', i);
            if (open < 0) break;
            int close = match(inner, open);
            if (close < 0) break;
            String obj = inner.substring(open, close + 1);
            i = close + 1;
            String id = Json.str(obj, "appId");
            String name = Json.str(obj, "name");
            if (id == null || name == null) continue;
            id = id.trim();
            name = cleanName(name);
            if (!id.matches(ID_RE) || name.isEmpty() || seen.contains(id)) continue;
            if (name.length() > 40) name = name.substring(0, 40).trim();
            seen.add(id);
            out.add(new String[]{id, name});
        }
        if (out.isEmpty()) return "";
        StringBuilder b = new StringBuilder("[");
        for (int k = 0; k < out.size(); k++) {
            if (k > 0) b.append(',');
            b.append("{\"id\":\"").append(Json.esc(out.get(k)[0]))
                    .append("\",\"name\":\"").append(Json.esc(out.get(k)[1])).append("\"}");
        }
        return b.append(']').toString();
    }

    /** Number of entries in a list produced by parseInstalledApps (0 for ""). */
    public static int count(String json) {
        if (json == null || json.isEmpty()) return 0;
        int n = 0, from = 0;
        while (true) {
            int k = json.indexOf("\"id\":\"", from);
            if (k < 0) break;
            n++;
            from = k + 6;
        }
        return n;
    }

    // ---- internals ----

    /** Content of the inner "data" array ([{...},{...}]) of the message, or null. */
    private static String dataArray(String msg) {
        int k = 0;
        while (k < msg.length()) {
            int d = msg.indexOf("\"data\"", k);
            if (d < 0) return null;
            int i = d + 6;
            while (i < msg.length() && Character.isWhitespace(msg.charAt(i))) i++;
            if (i >= msg.length() || msg.charAt(i) != ':') { k = d + 1; continue; }
            i++;
            while (i < msg.length() && Character.isWhitespace(msg.charAt(i))) i++;
            if (i >= msg.length()) return null;
            char c = msg.charAt(i);
            if (c == '"') {
                int[] end = new int[1];
                String str = readString(msg, i, end);
                if (str == null) return null;
                String r = fromText(str);
                if (r != null) return r;
                k = Math.max(end[0], i + 1);
                continue;
            }
            if (c == '{') {
                int close = match(msg, i);
                if (close < 0) return null;
                String obj = msg.substring(i + 1, close);
                int da = indexOfKey(obj, "data");
                if (da >= 0) {
                    int j = da + 6;
                    while (j < obj.length() && Character.isWhitespace(obj.charAt(j))) j++;
                    if (j >= obj.length() || obj.charAt(j) != ':') { k = close; continue; }
                    j++;
                    while (j < obj.length() && Character.isWhitespace(obj.charAt(j))) j++;
                    if (j >= obj.length()) return null;
                    char v = obj.charAt(j);
                    if (v == '[') {
                        int cb = match(obj, j);
                        if (cb > 0) return obj.substring(j + 1, cb);
                    } else if (v == '"') {
                        int[] end = new int[1];
                        String str = readString(obj, j, end);
                        if (str == null) return null;
                        String r = fromText(str);
                        if (r != null) return r;
                    }
                }
                k = close;
                continue;
            }
            if (c == '[') {
                int cb = match(msg, i);
                if (cb > 0) {
                    String arr = msg.substring(i + 1, cb).trim();
                    if (arr.startsWith("{")) return arr;
                }
                return null;
            }
            k = i + 1;
        }
        return null;
    }

    /** Array content from a string value that itself is JSON: "[...]" or "{\"data\":[...]}". Returns null if none. */
    private static String fromText(String str) {
        if (str == null) return null;
        String t = str.trim();
        if (t.startsWith("[")) {
            int cb = match(t, 0);
            if (cb > 0) {
                String arr = t.substring(1, cb).trim();
                if (arr.startsWith("{")) return arr;
            }
            return null;
        }
        if (t.startsWith("{")) return dataArray(t);
        return null;
    }

    /** Index of "key" followed by optional whitespace and a colon, or -1. */
    private static int indexOfKey(String s, String key) {
        String needle = "\"" + key + "\"";
        int from = 0;
        while (true) {
            int k = s.indexOf(needle, from);
            if (k < 0) return -1;
            int i = k + needle.length();
            while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++;
            if (i < s.length() && s.charAt(i) == ':') return k;
            from = k + 1;
        }
    }

    /** Index of the matching close bracket for s.charAt(open) ('{' or '['), skipping strings, or -1. */
    private static int match(String s, int open) {
        char o = s.charAt(open);
        char c = o == '{' ? '}' : (o == '[' ? ']' : 0);
        if (c == 0) return -1;
        int depth = 0;
        for (int i = open; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch == '"') {
                int close = skipString(s, i);
                if (close < 0) return -1;
                i = close;
                continue;
            }
            if (ch == o) depth++;
            else if (ch == c) {
                depth--;
                if (depth == 0) return i;
            }
        }
        return -1;
    }

    /** Index of the closing quote of a JSON string starting at s.charAt(quote), or -1. */
    private static int skipString(String s, int quote) {
        for (int i = quote + 1; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch == '\\') { i++; continue; }
            if (ch == '"') return i;
        }
        return -1;
    }

    /** Decodes the JSON string starting at s.charAt(quote); end[0] is set to the index after the closing quote. */
    private static String readString(String s, int quote, int[] end) {
        if (quote >= s.length() || s.charAt(quote) != '"') return null;
        StringBuilder b = new StringBuilder();
        int i = quote + 1;
        while (i < s.length()) {
            char ch = s.charAt(i++);
            if (ch == '"') { end[0] = i; return b.toString(); }
            if (ch == '\\' && i < s.length()) {
                char e = s.charAt(i++);
                switch (e) {
                    case 'n': b.append('\n'); break;
                    case 'r': b.append('\r'); break;
                    case 't': b.append('\t'); break;
                    case 'b': b.append('\b'); break;
                    case 'f': b.append('\f'); break;
                    case 'u':
                        if (i + 4 <= s.length()) {
                            try { b.append((char) Integer.parseInt(s.substring(i, i + 4), 16)); }
                            catch (Exception ignored) { }
                            i += 4;
                        }
                        break;
                    default: b.append(e);
                }
            } else {
                b.append(ch);
            }
        }
        return null;
    }

    private static String cleanName(String s) {
        StringBuilder b = new StringBuilder(s.length());
        boolean space = false;
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (Character.isWhitespace(c)) { space = true; continue; }
            if (c < 0x20 || c == 0x7f) continue;
            if (space && b.length() > 0) b.append(' ');
            space = false;
            b.append(c);
        }
        return b.toString().trim();
    }
}
