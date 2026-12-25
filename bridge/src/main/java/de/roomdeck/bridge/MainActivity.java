package de.roomdeck.bridge;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Base64;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * RoomDeck Studio: glass remote, TV-app designer and chat bridge in one app.
 * The WebView only shows the local page (https://appassets.androidplatform.net/assets/).
 * All TV, chat and WLAN-server traffic happens in BridgeService (foreground service).
 */
public class MainActivity extends Activity {
    private static final String TAG = "RoomDeckBridge";
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + APP_HOST + "/assets/index.html";
    private static final int REQ_CAMERA = 9;
    private static final int REQ_FILE = 21;
    private static long lastRendererRestart;

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private String appVersion = "5.0.0";

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            appVersion = getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception e) {
            Log.w(TAG, "Version lookup failed", e);
        }
        BridgeState.load(this);
        StudioStore.load(this);

        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        webView.setBackgroundColor(0xFF060A18);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setTextZoom(100);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.setSafeBrowsingEnabled(true);
        }

        webView.addJavascriptInterface(new Bridge(), "Android");
        webView.setWebViewClient(new LocalClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage message) {
                Log.d(TAG, message.message() + " @ " + message.sourceId() + ":" + message.lineNumber());
                return true;
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("image/*");
                    startActivityForResult(Intent.createChooser(i, "Bild wählen"), REQ_FILE);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        final FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF060A18);
        final View topScrim = new View(this);
        topScrim.setBackgroundColor(0xFF060A18);
        root.addView(topScrim, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, android.view.Gravity.TOP));
        root.addView(webView, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                @Override
                public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                    Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                    FrameLayout.LayoutParams wlp = (FrameLayout.LayoutParams) webView.getLayoutParams();
                    wlp.setMargins(bars.left, bars.top, bars.right, bars.bottom);
                    webView.setLayoutParams(wlp);
                    FrameLayout.LayoutParams slp = (FrameLayout.LayoutParams) topScrim.getLayoutParams();
                    slp.height = bars.top;
                    slp.leftMargin = bars.left;
                    slp.rightMargin = bars.right;
                    topScrim.setLayoutParams(slp);
                    return WindowInsets.CONSUMED;
                }
            });
        }
        setContentView(root);

        if (Build.VERSION.SDK_INT >= 33) {
            try {
                requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 7);
            } catch (Exception ignored) { }
        }
        try {
            Intent si = new Intent(this, BridgeService.class);
            startForegroundService(si);
        } catch (Exception e) {
            Log.w(TAG, "Service start failed", e);
        }

        if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
            webView.loadUrl(START_URL);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    @Override
    public void onBackPressed() {
        finish();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE) {
            Uri[] result = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) result = new Uri[]{data.getData()};
            if (filePathCallback != null) {
                filePathCallback.onReceiveValue(result);
                filePathCallback = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("Android");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    // ------------------------------------------------------------------
    // JavaScript bridge
    // ------------------------------------------------------------------
    private class Bridge {
        @JavascriptInterface
        public String getState() {
            StringBuilder b = new StringBuilder(640);
            b.append("{\"code\":\"").append(Json.esc(BridgeState.code))
                    .append("\",\"topic\":\"").append(Json.esc(BridgeState.topic()))
                    .append("\",\"tvIp\":\"").append(Json.esc(BridgeState.tvIp))
                    .append("\",\"tvName\":\"").append(Json.esc(BridgeState.tvName))
                    .append("\",\"tvModel\":\"").append(Json.esc(BridgeState.tvModel))
                    .append("\",\"power\":\"").append(Json.esc(BridgeState.power))
                    .append("\",\"ws\":").append(BridgeState.ws)
                    .append(",\"wsDetail\":\"").append(Json.esc(BridgeState.wsDetail))
                    .append("\",\"discovering\":").append(BridgeState.discovering)
                    .append(",\"found\":").append(BridgeState.foundJson)
                    .append(",\"relay\":").append(BridgeState.relayOk ? 1 : 0)
                    .append(",\"relayMode\":\"").append(Json.esc(BridgeState.relayMode)).append("\"")
                    .append(",\"relayDetail\":\"").append(Json.esc(BridgeState.relayDetail)).append("\"")
                    .append(",\"battery\":").append(batteryFree() ? 1 : 0)
                    .append(",\"cameraOn\":").append(BridgeState.cameraOn ? 1 : 0)
                    .append(",\"cameraPerm\":").append(cameraPerm() ? 1 : 0)
                    .append(",\"cameraMsg\":\"").append(Json.esc(BridgeState.cameraMsg)).append("\"")
                    .append(",\"testing\":").append(BridgeState.testing ? 1 : 0)
                    .append(",\"selftest\":\"").append(Json.esc(BridgeState.selftest)).append("\"")
                    .append(",\"service\":").append(BridgeService.isRunning() ? 1 : 0)
                    .append(",\"log\":").append(BridgeState.logJson())
                    .append(",\"version\":\"").append(Json.esc(appVersion)).append("\"}");
            return b.toString();
        }

        /* 5.4.0: in-app update from the public GitHub releases (see Updater). */
        @JavascriptInterface
        public String checkUpdate() {
            Updater.check(MainActivity.this, appVersion);
            return Updater.statusJson();
        }

        @JavascriptInterface
        public String getUpdate() {
            return Updater.statusJson();
        }

        @JavascriptInterface
        public String applyUpdate() {
            Updater.apply(MainActivity.this);
            return Updater.statusJson();
        }

        @JavascriptInterface
        public boolean setIp(String ip) {
            String v = ip == null ? "" : ip.trim();
            if (!validIp(v)) return false;
            boolean changed = !v.equals(BridgeState.tvIp);
            BridgeState.tvIp = v;
            if (changed) {
                BridgeState.tvName = "";
                BridgeState.tvModel = "";
                BridgeState.tvMac = "";
                BridgeState.power = "";
                BridgeState.ws = BridgeState.WS_OFF;
                BridgeState.wsDetail = "";
            }
            BridgeState.saveTv();
            BridgeService.submit("local:connect");
            return true;
        }

        @JavascriptInterface
        public void connect() {
            BridgeService.submit("local:connect");
        }

        @JavascriptInterface
        public void disconnect() {
            BridgeService.submit("local:disconnect");
        }

        @JavascriptInterface
        public void discover() {
            if (BridgeState.discovering) return;
            runDiscovery();
        }

        @JavascriptInterface
        public void sendKey(String key) {
            if (key != null && TvProtocol.keyCode(key) != null) BridgeService.submit("local:key:" + key);
        }

        @JavascriptInterface
        public void newCode() {
            BridgeState.resetCode();
            BridgeService.submit("local:reconnect");
        }

        @JavascriptInterface
        public void askBattery() {
            try {
                if (!batteryFree()) {
                    Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    i.setData(Uri.parse("package:" + getPackageName()));
                    startActivity(i);
                }
            } catch (Exception e) {
                try { startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception ignored) { }
            }
        }

        @JavascriptInterface
        public void openMouse() {
            runOnUiThread(new Runnable() {
                public void run() {
                    try { startActivity(new Intent(MainActivity.this, MouseActivity.class)); } catch (Exception e) { Log.w(TAG, "Mouse open failed", e); }
                }
            });
        }

        @JavascriptInterface
        public void mouseClick() {
            BridgeService.submit("local:mclick");
        }

        /** Opens a known Tizen app by name ("youtube", "roomdeck tv") or raw app id. */
        @JavascriptInterface
        public void openApp(String name) {
            String n = name == null ? "" : name.trim();
            if (n.isEmpty() || TvProtocol.appIds(n).isEmpty()) return;
            BridgeService.submit("local:app:" + n);
        }

        @JavascriptInterface
        public void setCameraView(boolean on) {
            if (!on) {
                BridgeState.cameraOn = false;
                BridgeState.cameraMsg = "Kamera-Blick aus";
                return;
            }
            if (!cameraPerm()) {
                runOnUiThread(new Runnable() {
                    public void run() {
                        try { requestPermissions(new String[]{"android.permission.CAMERA"}, REQ_CAMERA); } catch (Exception ignored) { }
                    }
                });
                BridgeState.cameraMsg = "Bitte Kamera-Erlaubnis geben";
                return;
            }
            BridgeState.cameraOn = true;
            BridgeState.cameraMsg = "Kamera-Blick an: Fotos gehen in den Chat";
            BridgeState.addLog("Kamera-Blick an");
        }

        @JavascriptInterface
        public void selfTest() {
            if (BridgeState.testing) return;
            BridgeState.testing = true;
            BridgeState.selftest = "Läuft …";
            final String topic = BridgeState.topic();
            new Thread(new Runnable() {
                public void run() {
                    StringBuilder r = new StringBuilder();
                    try {
                        long t0 = SystemClock.elapsedRealtime();
                        boolean ok = Ntfy.publish(Ntfy.BASE, topic, "RDACK 0 OK selbsttest " + System.currentTimeMillis());
                        r.append("Senden: ").append(ok ? "OK" : "fehlgeschlagen").append(" (").append(SystemClock.elapsedRealtime() - t0).append(" ms) | ");
                    } catch (Exception e) {
                        r.append("Senden: Fehler ").append(TvLink.shortErr(e)).append(" | ");
                    }
                    try {
                        long t0 = SystemClock.elapsedRealtime();
                        int n = Ntfy.poll(Ntfy.BASE, topic, "1m", 5000).size();
                        r.append("Abrufen: OK, ").append(n).append(" Nachricht(en) (").append(SystemClock.elapsedRealtime() - t0).append(" ms) | ");
                    } catch (Exception e) {
                        r.append("Abrufen: Fehler ").append(TvLink.shortErr(e)).append(" | ");
                    }
                    r.append("Dienst: ").append(BridgeService.isRunning() ? "läuft" : "aus");
                    r.append(" | Kanal: ").append(BridgeState.relayMode.isEmpty() ? "?" : BridgeState.relayMode).append(" (").append(BridgeState.relayDetail).append(")");
                    r.append(" | Akku: ").append(batteryFree() ? "frei" : "eingeschränkt");
                    BridgeState.selftest = r.toString();
                    BridgeState.testing = false;
                }
            }, "Bridge-selftest").start();
        }

        @JavascriptInterface
        public void copy(String text) {
            try {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("RoomDeck Code", text == null ? "" : text));
            } catch (Exception e) {
                Log.w(TAG, "Clipboard failed", e);
            }
        }

        @JavascriptInterface
        public String getVersion() {
            return appVersion;
        }

        // ---------------- RoomDeck Studio: TV app pairing, design and images ----------------

        @JavascriptInterface
        public String getStudio() {
            String ip = StudioStore.wifiIp();
            int port = LanServer.port();
            return "{\"tvCode\":\"" + Json.esc(StudioStore.tvCode())
                    + "\",\"design\":\"" + Json.esc(StudioStore.design())
                    + "\",\"lanIp\":\"" + Json.esc(ip)
                    + "\",\"lanPort\":" + port
                    + ",\"lanOn\":" + (LanServer.isRunning() && port > 0 ? 1 : 0)
                    + ",\"sending\":" + (StudioStore.sending ? 1 : 0)
                    + ",\"sendMsg\":\"" + Json.esc(StudioStore.sendMsg)
                    + "\",\"ps5Msg\":\"" + Json.esc(StudioStore.ps5Msg)
                    + "\",\"tvApps\":\"" + Json.esc(StudioStore.tvAppsJson)
                    + "\",\"tvAppsBusy\":" + (StudioStore.tvAppsBusy ? 1 : 0)
                    + ",\"tvAppsMsg\":\"" + Json.esc(StudioStore.tvAppsMsg) + "\"}";
        }

        @JavascriptInterface
        public String setTvCode(String code) {
            String c = code == null ? "" : code.trim().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
            if (c.length() < 4 || c.length() > 10) return "";
            StudioStore.saveTvCode(c);
            return c.toUpperCase(Locale.ROOT);
        }

        @JavascriptInterface
        public boolean setDesign(String json) {
            if (json == null || !json.startsWith("{") || json.length() > 60000) return false;
            StudioStore.load(MainActivity.this);
            if (!StudioStore.ready()) return false;
            StudioStore.saveDesign(json);
            return true;
        }

        @JavascriptInterface
        public String getLooks() {
            StudioStore.load(MainActivity.this);
            return StudioStore.looks();
        }

        @JavascriptInterface
        public String getLooksActive() {
            StudioStore.load(MainActivity.this);
            return String.valueOf(StudioStore.looksActive());
        }

        @JavascriptInterface
        public boolean setLooks(String json, int active) {
            StudioStore.load(MainActivity.this);
            if (!StudioStore.ready()) return false;
            return StudioStore.saveLooks(json, active);
        }

        /** Sends the look list (names, designs, small images) to the TV app over ntfy. */
        @JavascriptInterface
        public void sendLooks(String json) {
            StudioStore.load(MainActivity.this);
            final String topic = StudioStore.topic();
            final String ip = BridgeState.tvIp;
            if (topic.isEmpty() || ip == null || ip.isEmpty() || json == null) return;
            final String body = "LOOKS " + json;
            if (body.length() > 60000) return;
            new Thread(new Runnable() {
                public void run() {
                    Ntfy.publish(Ntfy.BASE, topic, body);
                }
            }, "Studio-looks").start();
        }

        @JavascriptInterface
        public boolean saveImage(String name, String dataUrl) {
            try {
                if (!StudioStore.validImageName(name) || dataUrl == null) return false;
                int comma = dataUrl.indexOf(',');
                if (comma < 0) return false;
                byte[] bytes = Base64.decode(dataUrl.substring(comma + 1), Base64.DEFAULT);
                return StudioStore.saveImage(name, bytes);
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public String getImage(String name) {
            try {
                File f = StudioStore.imageFile(name);
                if (f == null || !f.isFile() || f.length() > 2500000) return "";
                FileInputStream in = new FileInputStream(f);
                ByteArrayOutputStream b = new ByteArrayOutputStream();
                try {
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
                } finally {
                    in.close();
                }
                String mime = name.endsWith(".png") ? "image/png" : "image/jpeg";
                return "data:" + mime + ";base64," + Base64.encodeToString(b.toByteArray(), Base64.NO_WRAP);
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void sendDesign() {
            if (StudioStore.sending) return;
            StudioStore.load(MainActivity.this);
            final String topic = StudioStore.topic();
            final String design = StudioStore.design();
            if (topic.isEmpty()) { StudioStore.sendMsg = "Zuerst den TV-Code eintragen."; return; }
            if (design.isEmpty()) { StudioStore.sendMsg = "Es gibt noch kein Design zum Senden."; return; }
            if (!LanServer.isRunning()) {
                LanServer.start(StudioStore.imageDir(), LanServer.DEFAULT_PORT, new LanServer.DesignProvider() {
                    public String designJson() { return StudioStore.design(); }
                });
            }
            final String ip = StudioStore.wifiIp();
            final int port = LanServer.port();
            if (ip.isEmpty() || port <= 0) {
                StudioStore.sendMsg = "WLAN-Server ist nicht bereit. Handy mit dem WLAN verbinden und nochmal versuchen.";
                return;
            }
            StudioStore.sending = true;
            StudioStore.sendMsg = "Wird gesendet …";
            new Thread(new Runnable() {
                public void run() {
                    final String url = "http://" + ip + ":" + port + "/design?v=" + System.currentTimeMillis();
                    final boolean ok = Ntfy.publish(Ntfy.BASE, topic, "RDESIGN " + url);
                    StudioStore.sendMsg = ok
                            ? "Gesendet. Der TV aktualisiert sich in wenigen Sekunden."
                            : "Senden fehlgeschlagen – Internet am Handy prüfen und nochmal versuchen.";
                    StudioStore.sending = false;
                    BridgeState.addLog(ok ? "Design an TV gesendet" : "Design senden fehlgeschlagen");
                }
            }, "Studio-send").start();
        }

        /** PS5 shortcut: start RoomDeck TV on the TV and tell it to show the HDMI input. */
        @JavascriptInterface
        public void openPs5(final int hdmi) {
            StudioStore.load(MainActivity.this);
            final String topic = StudioStore.topic();
            final String ip = BridgeState.tvIp;
            final int port = hdmi >= 1 && hdmi <= 4 ? hdmi : 1;
            if (ip == null || ip.isEmpty()) {
                StudioStore.ps5Msg = "Erst den Fernseher verbinden.";
                return;
            }
            if (topic.isEmpty()) {
                BridgeService.submit("local:key:source");
                StudioStore.ps5Msg = "Quellenliste geöffnet – HDMI " + port + " wählen. Mit TV-Code öffnet PS5 direkt.";
                return;
            }
            StudioStore.ps5Msg = "RoomDeck TV wird geöffnet …";
            new Thread(new Runnable() {
                public void run() {
                    boolean started = SamsungRest.launchApp(ip, TvProtocol.TV_APP_ID);
                    boolean sent = started && Ntfy.publish(Ntfy.BASE, topic, "RDCMD hdmi " + port);
                    if (sent) {
                        StudioStore.ps5Msg = "RoomDeck TV öffnet HDMI " + port + " in wenigen Sekunden.";
                        BridgeState.addLog("PS5: HDMI " + port + " über RoomDeck TV");
                    } else if (started) {
                        StudioStore.ps5Msg = "RoomDeck TV ist offen – nochmal tippen, falls HDMI nicht startet.";
                        BridgeState.addLog("PS5: RoomDeck TV gestartet, Befehl nicht gesendet");
                    } else {
                        BridgeService.submit("local:key:source");
                        StudioStore.ps5Msg = "RoomDeck TV nicht gefunden – Quellenliste geöffnet. HDMI " + port + " wählen.";
                        BridgeState.addLog("PS5: Quellenliste geöffnet");
                    }
                }
            }, "Studio-ps5").start();
        }

        /** Asks the TV (over the paired remote channel) for its installed apps. */
        @JavascriptInterface
        public boolean tvApps() {
            StudioStore.load(MainActivity.this);
            if (!BridgeService.isRunning()) {
                StudioStore.tvAppsBusy = false;
                StudioStore.tvAppsMsg = "Der Hintergrunddienst startet noch – gleich nochmal tippen.";
                return false;
            }
            StudioStore.tvAppsJson = "";
            StudioStore.tvAppsBusy = true;
            StudioStore.tvAppsMsg = "Suche Apps auf dem Fernseher …";
            BridgeService.submit("local:tvapps");
            return true;
        }
    }

    private boolean batteryFree() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            return pm == null || pm.isIgnoringBatteryOptimizations(getPackageName());
        } catch (Exception e) {
            return true;
        }
    }

    private boolean cameraPerm() {
        try {
            return checkSelfPermission("android.permission.CAMERA") == PackageManager.PERMISSION_GRANTED;
        } catch (Exception e) {
            return false;
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_CAMERA) {
            if (grantResults != null && grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                BridgeState.cameraOn = true;
                BridgeState.cameraMsg = "Kamera-Blick an: Fotos gehen in den Chat";
                BridgeState.addLog("Kamera-Blick an");
            } else {
                BridgeState.cameraMsg = "Kamera-Erlaubnis nicht erteilt";
            }
        }
    }

    private static boolean validIp(String ip) {
        if (!ip.matches("\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}")) return false;
        for (String part : ip.split("\\.")) {
            try {
                if (Integer.parseInt(part) > 255) return false;
            } catch (Exception e) {
                return false;
            }
        }
        return true;
    }

    // ------------------------------------------------------------------
    // SSDP discovery for Samsung TVs on the same Wi-Fi
    // ------------------------------------------------------------------
    private void runDiscovery() {
        BridgeState.discovering = true;
        new Thread(new Runnable() {
            public void run() {
                LinkedHashMap<String, String> seen = new LinkedHashMap<>();
                List<String> ips = new ArrayList<>();
                WifiManager.MulticastLock lock = null;
                DatagramSocket ds = null;
                try {
                    WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                    if (wm != null) {
                        lock = wm.createMulticastLock("roomdeck-bridge");
                        lock.setReferenceCounted(false);
                        lock.acquire();
                    }
                    ds = new DatagramSocket();
                    ds.setSoTimeout(700);
                    InetAddress group = InetAddress.getByName("239.255.255.250");
                    String[] sts = {"urn:dial-multiscreen-org:service:dial:1", "urn:samsung.com:device:RemoteControlReceiver:1"};
                    for (int round = 0; round < 3; round++) {
                        for (String st : sts) {
                            String m = "M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: \"ssdp:discover\"\r\nMX: 2\r\nST: " + st + "\r\n\r\n";
                            byte[] b = m.getBytes(StandardCharsets.US_ASCII);
                            try { ds.send(new DatagramPacket(b, b.length, group, 1900)); } catch (IOException ignored) { }
                        }
                        if (round < 2) Thread.sleep(450);
                    }
                    long end = System.currentTimeMillis() + 3500;
                    byte[] buf = new byte[4096];
                    Pattern loc = Pattern.compile("(?i)LOCATION:\\s*https?://([0-9.]+)");
                    while (System.currentTimeMillis() < end) {
                        try {
                            DatagramPacket p = new DatagramPacket(buf, buf.length);
                            ds.receive(p);
                            String s = new String(p.getData(), 0, p.getLength(), StandardCharsets.US_ASCII);
                            Matcher mm = loc.matcher(s);
                            if (mm.find()) {
                                String ip = mm.group(1);
                                if (isPrivate(ip) && !ips.contains(ip)) ips.add(ip);
                            }
                        } catch (SocketTimeoutException te) {
                            // nothing heard in this slice; keep listening until the end time
                        }
                    }
                } catch (Exception e) {
                    BridgeState.addLog("Suche: " + TvLink.shortErr(e));
                } finally {
                    if (ds != null) ds.close();
                    if (lock != null) {
                        try { lock.release(); } catch (Exception ignored) { }
                    }
                }
                for (String ip : ips) {
                    try {
                        String body = SamsungRest.get("http://" + ip + ":8001/api/v2/", 2500);
                        if (body == null || body.indexOf("\"device\"") < 0) continue;
                        String name = Json.str(body, "name");
                        String model = Json.str(body, "modelName");
                        seen.put(ip, "{\"ip\":\"" + Json.esc(ip) + "\",\"name\":\""
                                + Json.esc(name == null || name.isEmpty() ? "Samsung TV" : name)
                                + "\",\"model\":\"" + Json.esc(model == null ? "" : model) + "\"}");
                    } catch (Exception ignored) { }
                }
                StringBuilder b = new StringBuilder("[");
                boolean firstItem = true;
                for (String v : seen.values()) {
                    if (!firstItem) b.append(",");
                    b.append(v);
                    firstItem = false;
                }
                b.append("]");
                BridgeState.foundJson = b.toString();
                BridgeState.discovering = false;
                BridgeState.addLog(seen.isEmpty() ? "Kein Samsung-TV gefunden – IP von Hand eingeben" : seen.size() + " Fernseher gefunden");
            }
        }, "Bridge-ssdp").start();
    }

    private static boolean isPrivate(String ip) {
        String[] p = ip.split("\\.");
        if (p.length != 4) return false;
        try {
            int a = Integer.parseInt(p[0]);
            int b = Integer.parseInt(p[1]);
            if (a == 10) return true;
            if (a == 192 && b == 168) return true;
            return a == 172 && b >= 16 && b <= 31;
        } catch (Exception e) {
            return false;
        }
    }

    // ------------------------------------------------------------------
    // Local asset "server": https://appassets.androidplatform.net/assets/...
    // ------------------------------------------------------------------
    private class LocalClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri != null && "https".equals(uri.getScheme()) && APP_HOST.equals(uri.getHost())) {
                String path = uri.getPath();
                if (path == null || path.equals("/") || path.equals("/assets") || path.equals("/assets/")) {
                    path = "/assets/index.html";
                }
                if (!path.startsWith("/assets/")) return notFound();
                String relative = path.substring("/assets/".length());
                if (relative.isEmpty()) relative = "index.html";
                return assetResponse(relative);
            }
            return notFound();
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return true;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, android.webkit.WebResourceError error) {
            if (request.isForMainFrame()) {
                Log.e(TAG, "Main frame error: " + error.getDescription());
                showLoadError(view);
            }
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            Log.w(TAG, "WebView renderer gone, didCrash=" + detail.didCrash());
            if (webView != null) {
                webView.destroy();
                webView = null;
            }
            long now = SystemClock.elapsedRealtime();
            boolean again = now - lastRendererRestart < 5000;
            lastRendererRestart = now;
            if (again || isFinishing()) finish();
            else recreate();
            return true;
        }
    }

    private WebResourceResponse assetResponse(String relative) {
        String mime = mimeOf(relative);
        boolean text = mime.startsWith("text/") || mime.endsWith("javascript") || mime.endsWith("json") || mime.endsWith("svg+xml");
        try {
            InputStream in = getAssets().open("www/" + relative);
            return new WebResourceResponse(mime, text ? "utf-8" : null, in);
        } catch (IOException e) {
            return notFound();
        }
    }

    private static String mimeOf(String path) {
        String p = path.toLowerCase(Locale.ROOT);
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".json")) return "application/json";
        return "application/octet-stream";
    }

    private static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null,
                new ByteArrayInputStream("Nicht gefunden".getBytes(StandardCharsets.UTF_8)));
    }

    /** Local page could not be served: show a tiny offline page whose link reloads the app. */
    private void showLoadError(WebView view) {
        if (view == null || isFinishing()) return;
        String html = "<!doctype html><html lang='de'><meta charset='utf-8'>"
                + "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                + "<body style='margin:0;padding:40px 24px;font-family:sans-serif;background:#0D1811;color:#FBFAF7;text-align:center'>"
                + "<h1 style='font-size:22px;margin:0 0 10px'>RoomDeck Studio konnte nicht laden</h1>"
                + "<p style='color:#B9C4BE;line-height:1.5;margin:0 0 22px'>Die App-Dateien konnten nicht gelesen werden. Bitte tippe auf „Neu laden“.</p>"
                + "<a href='" + START_URL + "' style='display:inline-block;background:#9CFF8F;color:#14131A;font-weight:700;text-decoration:none;padding:14px 22px;border-radius:12px'>Neu laden</a>"
                + "</body></html>";
        view.loadDataWithBaseURL(START_URL, html, "text/html", "utf-8", START_URL);
    }
}
