package de.roomdeck.bridge;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * Plain HTTP helpers for the TV: device info (/api/v2/), app launch
 * (POST /api/v2/applications/:id) and Wake-on-LAN. Pure Java, testable on the desktop JVM.
 */
public final class SamsungRest {
    private SamsungRest() { }

    public static String get(String url, int timeoutMs) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(timeoutMs);
        c.setReadTimeout(timeoutMs);
        c.setRequestMethod("GET");
        c.setUseCaches(false);
        try {
            int code = c.getResponseCode();
            if (code != 200) return null;
            return readAll(c.getInputStream());
        } finally {
            c.disconnect();
        }
    }

    /** POST /api/v2/applications/:id on the TV at <ip>:8001. */
    public static boolean launchApp(String ip, String appId) {
        if (ip == null || ip.isEmpty()) return false;
        return launchAppAt("http://" + ip + ":8001", appId);
    }

    /** POST /api/v2/applications/:id. The TV answers "true" when it opened the app. */
    public static boolean launchAppAt(String baseUrl, String appId) {
        if (baseUrl == null || baseUrl.isEmpty() || appId == null || appId.isEmpty()) return false;
        HttpURLConnection c = null;
        try {
            String enc = URLEncoder.encode(appId, "UTF-8").replace("+", "%20");
            c = (HttpURLConnection) new URL(baseUrl + "/api/v2/applications/" + enc).openConnection();
            c.setConnectTimeout(4000);
            c.setReadTimeout(5000);
            c.setRequestMethod("POST");
            c.setDoOutput(true);
            c.setFixedLengthStreamingMode(0);
            OutputStream o = c.getOutputStream();
            o.flush();
            o.close();
            int code = c.getResponseCode();
            String body = code == 200 ? readAll(c.getInputStream()).trim() : "";
            return code == 200 && "true".equalsIgnoreCase(body);
        } catch (Exception e) {
            return false;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    /** 6 x 0xFF + 16 x MAC, or null when the MAC is not a valid 6-byte address. */
    public static byte[] magicPacket(String mac) {
        if (mac == null) return null;
        String hex = mac.replace(":", "").replace("-", "").trim();
        if (!hex.matches("[0-9A-Fa-f]{12}")) return null;
        byte[] m = new byte[6];
        for (int i = 0; i < 6; i++) m[i] = (byte) Integer.parseInt(hex.substring(i * 2, i * 2 + 2), 16);
        byte[] p = new byte[6 + 16 * 6];
        for (int i = 0; i < 6; i++) p[i] = (byte) 0xFF;
        for (int r = 0; r < 16; r++) System.arraycopy(m, 0, p, 6 + r * 6, 6);
        return p;
    }

    public static boolean wakeOnLan(String mac, String ip) {
        return wakeOnLan(mac, ip, new int[]{9, 7});
    }

    /** Sends the magic packet to the broadcast address, the TV address and (tests) any port given. */
    public static boolean wakeOnLan(String mac, String ip, int[] ports) {
        byte[] p = magicPacket(mac);
        if (p == null) return false;
        DatagramSocket s = null;
        boolean sent = false;
        try {
            s = new DatagramSocket();
            s.setBroadcast(true);
            String[] targets = {"255.255.255.255", ip};
            for (String t : targets) {
                if (t == null || t.isEmpty()) continue;
                InetAddress addr;
                try { addr = InetAddress.getByName(t); } catch (Exception e) { continue; }
                for (int port : ports) {
                    try {
                        s.send(new DatagramPacket(p, p.length, addr, port));
                        sent = true;
                    } catch (Exception ignored) { }
                }
            }
        } catch (Exception e) {
            return false;
        } finally {
            if (s != null) s.close();
        }
        return sent;
    }

    public static String readAll(InputStream in) throws IOException {
        if (in == null) return "";
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int n;
        while ((n = in.read(buf)) > 0) {
            b.write(buf, 0, n);
            if (b.size() > 1 << 20) break;
        }
        in.close();
        return new String(b.toByteArray(), StandardCharsets.UTF_8);
    }
}
