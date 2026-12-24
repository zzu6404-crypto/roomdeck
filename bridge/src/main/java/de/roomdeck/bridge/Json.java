package de.roomdeck.bridge;

/**
 * Tiny JSON helpers for the bridge protocol. No Android imports, so the same
 * code runs in the desktop JVM tests.
 */
public final class Json {
    private Json() { }

    public static String esc(String s) {
        if (s == null) return "";
        StringBuilder b = new StringBuilder(s.length() + 16);
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"': b.append("\\\""); break;
                case '\\': b.append("\\\\"); break;
                case '\n': b.append("\\n"); break;
                case '\r': b.append("\\r"); break;
                case '\t': b.append("\\t"); break;
                default:
                    if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
                    else b.append(c);
            }
        }
        return b.toString();
    }

    /** First string value of "key":"..." in flat JSON, or null. Understands common escapes. */
    public static String str(String json, String key) {
        if (json == null) return null;
        String needle = "\"" + key + "\"";
        int from = 0;
        while (true) {
            int k = json.indexOf(needle, from);
            if (k < 0) return null;
            int i = k + needle.length();
            while (i < json.length() && Character.isWhitespace(json.charAt(i))) i++;
            if (i >= json.length() || json.charAt(i) != ':') { from = k + 1; continue; }
            i++;
            while (i < json.length() && Character.isWhitespace(json.charAt(i))) i++;
            if (i >= json.length() || json.charAt(i) != '"') return null;
            i++;
            StringBuilder b = new StringBuilder();
            while (i < json.length()) {
                char c = json.charAt(i++);
                if (c == '"') return b.toString();
                if (c == '\\' && i < json.length()) {
                    char e = json.charAt(i++);
                    switch (e) {
                        case 'n': b.append('\n'); break;
                        case 'r': b.append('\r'); break;
                        case 't': b.append('\t'); break;
                        case 'b': b.append('\b'); break;
                        case 'f': b.append('\f'); break;
                        case 'u':
                            if (i + 4 <= json.length()) {
                                try { b.append((char) Integer.parseInt(json.substring(i, i + 4), 16)); }
                                catch (Exception ignored) { }
                                i += 4;
                            }
                            break;
                        default: b.append(e);
                    }
                } else {
                    b.append(c);
                }
            }
            return null;
        }
    }

    /** Numeric value of "key":123, or the fallback. */
    public static long num(String json, String key, long fallback) {
        if (json == null) return fallback;
        String needle = "\"" + key + "\"";
        int k = json.indexOf(needle);
        if (k < 0) return fallback;
        int i = k + needle.length();
        while (i < json.length() && Character.isWhitespace(json.charAt(i))) i++;
        if (i >= json.length() || json.charAt(i) != ':') return fallback;
        i++;
        while (i < json.length() && Character.isWhitespace(json.charAt(i))) i++;
        int start = i;
        while (i < json.length() && (Character.isDigit(json.charAt(i)) || json.charAt(i) == '-')) i++;
        if (i == start) return fallback;
        try { return Long.parseLong(json.substring(start, i)); }
        catch (Exception e) { return fallback; }
    }
}
