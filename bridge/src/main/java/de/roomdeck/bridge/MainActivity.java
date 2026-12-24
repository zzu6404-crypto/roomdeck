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
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayInputStream;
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
 * RoomDeck Bridge: a small control panel for the TV bridge.
 * The WebView only shows the local page (https://appassets.androidplatform.net/assets/).
 * All TV and chat traffic happens in BridgeService (foreground service).
 */
public class MainActivity extends Activity {
    private static final String TAG = "RoomDeckBridge";
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + APP_HOST + "/assets/index.html";
    private static final int REQ_CAMERA = 9;
    private static long lastRendererRestart;

    private WebView webView;
    private String appVersion = "1.0.3";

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

        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        webView.setBackgroundColor(0xFF0D1811);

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
        });

        final FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF0D1811);
        final View topScrim = new View(this);
        topScrim.setBackgroundColor(0xFF0D1811);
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
                + "<h1 style='font-size:22px;margin:0 0 10px'>RoomDeck Bridge konnte nicht laden</h1>"
                + "<p style='color:#B9C4BE;line-height:1.5;margin:0 0 22px'>Die App-Dateien konnten nicht gelesen werden. Bitte tippe auf „Neu laden“.</p>"
                + "<a href='" + START_URL + "' style='display:inline-block;background:#9CFF8F;color:#14131A;font-weight:700;text-decoration:none;padding:14px 22px;border-radius:12px'>Neu laden</a>"
                + "</body></html>";
        view.loadDataWithBaseURL(START_URL, html, "text/html", "utf-8", START_URL);
    }
}
