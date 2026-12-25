package de.roomdeck.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.LinkAddress;
import android.net.LinkProperties;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.SystemClock;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.MediaStore;
import android.provider.Settings;
import android.graphics.Insets;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Collections;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * RoomDeck: one offline WebView activity with a small, audited native bridge.
 * The bridge only exposes the functions the UI needs: network info, clipboard,
 * external links, design file save/share, and the official Apps2Samsung helper.
 */
public class MainActivity extends Activity {
    private static long lastRendererRestart;
    private static final String TAG = "RoomDeck";
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + APP_HOST + "/assets/index.html";

    // Official helper, pinned release and SHA-256 (from the Apps2Samsung v3.3.3-beta release API, 25.12.2026).
    // 3.3.3-beta fixes install failed[118] from the wrong signature when installing under a new package id.
    private static final String HELPER_PACKAGE = "nl.madebypatrick.apps2samsung";
    private static final String HELPER_URL =
            "https://github.com/Apps2Samsung/Apps2Samsung/releases/download/v3.3.3-beta/Apps2Samsung-v3.3.3-beta-android.apk";
    private static final String HELPER_SHA256 =
            "ea272ff10c842ab680af375f3a591665abac68b3723bd1908392e5cfccd7089a";
    private static final String HELPER_FILE = "Apps2Samsung-3.3.3-beta-android.apk";
    private static final String COUCHTV_WGT_URL =
            "https://github.com/Seagey/couch-tv/releases/latest/download/couch-tv-samsung.wgt";

    private WebView webView;
    private volatile boolean helperDownloadRunning = false;
    private volatile File pendingInstallApk = null;
    private String appVersion = "1.1.0";

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            appVersion = getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception e) {
            Log.w(TAG, "Version lookup failed", e);
        }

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
        // Respect <meta name="viewport"> so layout width and scale match the page on every device.
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.setSafeBrowsingEnabled(true);
        }

        webView.addJavascriptInterface(new Bridge(), "RoomDeckNative");
        webView.setWebViewClient(new LocalClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage message) {
                Log.d(TAG, message.message() + " @ " + message.sourceId() + ":" + message.lineNumber());
                return true;
            }
        });

        // Android 15 (targetSdk 35) draws the app edge-to-edge. Keep the WebView
        // between the system bars and paint a dark strip behind the status bar
        // and the paper colour behind the navigation bar.
        final FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFFFBFAF7);
        final View topScrim = new View(this);
        topScrim.setBackgroundColor(0xFF0B1410);
        root.addView(topScrim, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, Gravity.TOP));
        root.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                @Override
                public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                    Insets bars = insets.getInsets(
                            WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()
                                    | WindowInsets.Type.ime());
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
        applySystemBarAppearance();
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                    new OnBackInvokedCallback() {
                        @Override
                        public void onBackInvoked() {
                            handleBack();
                        }
                    });
        }

        if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
            String start = startUrlFor(getIntent());
            webView.loadUrl(start != null ? start : START_URL);
        }
    }

    /** App shortcuts open the local page with a tab hash; every other intent data URL is ignored. */
    private static String startUrlFor(Intent intent) {
        if (intent == null) return null;
        Uri data = intent.getData();
        if (data == null) return null;
        if (!"https".equals(data.getScheme()) || !APP_HOST.equals(data.getHost())) return null;
        String path = data.getPath();
        if (path == null || !path.startsWith("/assets/")) return null;
        return data.toString();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String url = startUrlFor(intent);
        if (url != null && webView != null) {
            webView.loadUrl(url);
        }
    }

    /** Dark navigation icons on the paper-coloured bottom bar, light icons on the dark top bar. */
    private void applySystemBarAppearance() {
        try {
            Window window = getWindow();
            if (window == null) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                WindowInsetsController controller = window.getInsetsController();
                if (controller != null) {
                    controller.setSystemBarsAppearance(
                            WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                            WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                                    | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
                }
            } else {
                View decor = window.getDecorView();
                decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            }
        } catch (Exception e) {
            Log.w(TAG, "System bar appearance failed", e);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    @Override
    protected void onResume() {
        super.onResume();
        applySystemBarAppearance();
        if (webView != null) {
            webView.post(new Runnable() {
                @Override
                public void run() {
                    if (webView == null) return;
                    // Let the page drop stale status first, then continue a pending install.
                    webView.evaluateJavascript(
                            "window.onNativeResume&&window.onNativeResume();", null);
                    resumePendingInstaller();
                }
            });
        }
    }

    @Override
    public void onBackPressed() {
        handleBack();
    }

    /** Ask the page first; close the app only when the page did not use the back action. */
    private void handleBack() {
        if (webView == null) {
            finish();
            return;
        }
        webView.evaluateJavascript(
                "(function(){try{return !!(window.roomdeckBack&&window.roomdeckBack());}catch(e){return false;}})()",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        if (!"true".equals(value)) finish();
                    }
                });
    }

    /** After the user granted "install unknown apps", continue straight to the installer. */
    private void resumePendingInstaller() {
        final File apk = pendingInstallApk;
        if (apk == null || !apk.isFile()) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !getPackageManager().canRequestPackageInstalls()) {
            return;
        }
        pendingInstallApk = null;
        launchInstaller(apk);
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("RoomDeckNative");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    // ---------------------------------------------------------------------
    // Local asset server: https://appassets.androidplatform.net/assets/...
    // ---------------------------------------------------------------------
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
            // Keep the WebView offline: no third-party subresources, no cleartext.
            return blocked();
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return handleUri(request.getUrl());
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return handleUri(Uri.parse(url));
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            if (view != null) {
                view.evaluateJavascript("window.onNativeResume&&window.onNativeResume();", null);
            }
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) {
                Log.e(TAG, "Main frame error: " + error.getDescription());
                showLoadError(view);
            }
        }

        @Override
        public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse errorResponse) {
            if (request.isForMainFrame()) {
                Log.e(TAG, "Main frame HTTP " + errorResponse.getStatusCode());
                showLoadError(view);
            }
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            // The WebView renderer died (for example low memory). Drop the dead view and rebuild
            // the screen once; if it dies again right away, close instead of looping.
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

    /** Local page could not be served: show a tiny offline page whose link reloads the app. */
    private void showLoadError(WebView view) {
        if (view == null || isFinishing()) return;
        String html = "<!doctype html><html lang='de'><meta charset='utf-8'>"
                + "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                + "<body style='margin:0;padding:40px 24px;font-family:sans-serif;background:#FBFAF7;color:#14131A;text-align:center'>"
                + "<h1 style='font-size:22px;margin:0 0 10px'>RoomDeck konnte nicht laden</h1>"
                + "<p style='color:#555;line-height:1.5;margin:0 0 22px'>Die App-Dateien konnten nicht gelesen werden. Bitte tippe auf „Neu laden“.</p>"
                + "<a href='" + START_URL + "' style='display:inline-block;padding:14px 24px;border-radius:14px;background:#14131A;color:#fff;text-decoration:none;font-weight:700'>Neu laden</a>"
                + "</body></html>";
        view.loadDataWithBaseURL(START_URL, html, "text/html", "utf-8", null);
    }

    private boolean handleUri(Uri uri) {
        if (uri == null) return true;
        if ("https".equals(uri.getScheme()) && APP_HOST.equals(uri.getHost())) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        if ("http".equals(scheme) || "https".equals(scheme)) {
            openExternal(uri.toString());
        } else if ("apps2samsung".equals(scheme)) {
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                intent.addCategory(Intent.CATEGORY_BROWSABLE);
                startActivity(intent);
            } catch (Exception e) {
                Log.w(TAG, "No app handles " + uri, e);
            }
        }
        return true;
    }

    private WebResourceResponse assetResponse(String relative) {
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-cache");
        headers.put("Access-Control-Allow-Origin", "*");
        if (relative.indexOf('\0') >= 0 || relative.startsWith("/") || relative.contains("..")) {
            return notFound();
        }
        String mime = mimeFor(relative);
        String charset = mime.startsWith("text/") || mime.contains("javascript")
                || mime.contains("json") || mime.contains("svg") ? "utf-8" : null;
        try {
            InputStream stream = getAssets().open("www/" + relative);
            return new WebResourceResponse(mime, charset, 200, "OK", headers, stream);
        } catch (IOException e) {
            Log.w(TAG, "Asset not found: " + relative);
            return notFound();
        }
    }

    private WebResourceResponse notFound() {
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-store");
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", headers,
                new ByteArrayInputStream("Not found".getBytes(StandardCharsets.UTF_8)));
    }

    private WebResourceResponse blocked() {
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-store");
        return new WebResourceResponse("text/plain", "utf-8", 403, "Forbidden", headers,
                new ByteArrayInputStream(new byte[0]));
    }

    private static String mimeFor(String name) {
        String lower = name.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".js")) return "application/javascript";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".woff")) return "font/woff";
        if (lower.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    // ---------------------------------------------------------------------
    // Helpers shared by the bridge
    // ---------------------------------------------------------------------
    private void openExternal(String url) {
        try {
            Uri uri = Uri.parse(url);
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
            if (!"http".equals(scheme) && !"https".equals(scheme)) return;
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            intent.addCategory(Intent.CATEGORY_BROWSABLE);
            startActivity(intent);
        } catch (Exception e) {
            Log.w(TAG, "Could not open " + url, e);
        }
    }

    private void emitEvent(JSONObject payload) {
        final String json = payload.toString();
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (webView != null) {
                    webView.evaluateJavascript(
                            "window.onNativeEvent&&window.onNativeEvent(" + JSONObject.quote(json) + ");", null);
                }
            }
        });
    }

    private void emitHelper(String phase, int percent, long received, long total, String message) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("type", "helper_download");
            payload.put("phase", phase);
            payload.put("percent", percent);
            payload.put("received", received);
            payload.put("total", total);
            payload.put("message", message == null ? "" : message);
            emitEvent(payload);
        } catch (Exception e) {
            Log.w(TAG, "Could not emit helper event", e);
        }
    }

    private static String safeName(String name) {
        String base = name == null ? "game-room.roomdeck.json" : name;
        base = base.replaceAll("[^A-Za-z0-9._-]", "_");
        if (base.isEmpty() || base.equals(".") || base.equals("..")) base = "game-room.roomdeck.json";
        if (base.length() > 80) base = base.substring(0, 80);
        return base;
    }

    private static void writeBytes(File file, byte[] data) throws IOException {
        File parent = file.getParentFile();
        if (parent != null && !parent.exists() && !parent.mkdirs()) {
            throw new IOException("Ordner konnte nicht angelegt werden.");
        }
        FileOutputStream out = new FileOutputStream(file);
        try {
            out.write(data);
            out.flush();
        } finally {
            out.close();
        }
    }

    private static String sha256Hex(File file) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        FileInputStream in = new FileInputStream(file);
        try {
            byte[] buffer = new byte[65536];
            int read;
            while ((read = in.read(buffer)) > 0) digest.update(buffer, 0, read);
        } finally {
            in.close();
        }
        byte[] hash = digest.digest();
        StringBuilder hex = new StringBuilder();
        for (byte b : hash) hex.append(String.format(Locale.ROOT, "%02x", b));
        return hex.toString();
    }

    private String activeLanIp() {
        String ip = "";
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm != null) {
                Network network = cm.getActiveNetwork();
                if (network != null) {
                    NetworkCapabilities caps = cm.getNetworkCapabilities(network);
                    boolean lan = caps != null && (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                            || caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET));
                    if (lan) {
                        LinkProperties props = cm.getLinkProperties(network);
                        if (props != null) {
                            for (LinkAddress link : props.getLinkAddresses()) {
                                InetAddress address = link.getAddress();
                                if (address instanceof Inet4Address && !address.isLoopbackAddress()
                                        && !address.isLinkLocalAddress() && address.isSiteLocalAddress()) {
                                    ip = address.getHostAddress();
                                    break;
                                }
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "LinkProperties lookup failed", e);
        }
        if (!ip.isEmpty()) return ip;

        // Fallback for phones where the active-network route is hidden: scan WLAN interfaces.
        String best = "";
        int bestScore = -1;
        try {
            for (NetworkInterface nif : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!nif.isUp() || nif.isLoopback()) continue;
                String name = nif.getName().toLowerCase(Locale.ROOT);
                if (name.startsWith("rmnet") || name.startsWith("ccmni") || name.startsWith("pdp")
                        || name.startsWith("tun") || name.startsWith("ppp") || name.startsWith("dummy")) {
                    continue;
                }
                int score = name.startsWith("wlan") || name.startsWith("wifi") ? 10
                        : (name.startsWith("eth") ? 8 : 1);
                for (InetAddress address : Collections.list(nif.getInetAddresses())) {
                    if (address instanceof Inet4Address && !address.isLoopbackAddress()
                            && !address.isLinkLocalAddress() && address.isSiteLocalAddress()) {
                        if (score > bestScore) {
                            bestScore = score;
                            best = address.getHostAddress();
                        }
                    }
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Interface scan failed", e);
        }
        return best;
    }

    private String networkInfoJson() {
        String ip = "";
        String type = "Offline";
        boolean connected = false;
        String hint = "";
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm != null) {
                Network network = cm.getActiveNetwork();
                if (network != null) {
                    connected = true;
                    NetworkCapabilities caps = cm.getNetworkCapabilities(network);
                    if (caps != null) {
                        if (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) {
                            type = "WLAN";
                        } else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) {
                            type = "LAN";
                        } else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) {
                            type = "Mobilfunk";
                            hint = "Verbinde dein Handy mit dem WLAN des Fernsehers.";
                        } else {
                            type = "Verbunden";
                        }
                    }
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Connectivity lookup failed", e);
        }
        if ("WLAN".equals(type) || "LAN".equals(type)) {
            ip = activeLanIp();
            if (ip.isEmpty()) hint = "Keine lokale IP gefunden. Öffne die WLAN-Details in den Android-Einstellungen.";
        } else if ("Offline".equals(type)) {
            hint = "Aktiviere WLAN und verbinde dich mit dem Netz deines Fernsehers.";
        }
        try {
            JSONObject out = new JSONObject();
            out.put("ip", ip);
            out.put("type", type);
            out.put("connected", connected);
            out.put("hint", hint);
            return out.toString();
        } catch (Exception e) {
            return "{\"ip\":\"\",\"type\":\"Offline\",\"connected\":false,\"hint\":\"\"}";
        }
    }

    private void downloadToFile(String urlText, File target) throws Exception {
        URL current = new URL(urlText);
        HttpURLConnection connection = null;
        for (int redirect = 0; redirect < 8; redirect++) {
            if (!"https".equalsIgnoreCase(current.getProtocol())) {
                throw new IOException("Download nur über HTTPS erlaubt.");
            }
            connection = (HttpURLConnection) current.openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(30000);
            connection.setReadTimeout(45000);
            connection.setRequestProperty("User-Agent", "RoomDeck/" + appVersion + " (Android)");
            connection.setRequestProperty("Accept", "application/octet-stream");
            int code = connection.getResponseCode();
            if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                String location = connection.getHeaderField("Location");
                connection.disconnect();
                if (location == null) throw new IOException("Weiterleitung ohne Ziel.");
                current = new URL(current, location);
                continue;
            }
            if (code != 200) throw new IOException("Download fehlgeschlagen (HTTP " + code + ").");
            long total = connection.getContentLengthLong();
            long received = 0;
            long lastEmit = 0;
            InputStream in = connection.getInputStream();
            FileOutputStream out = new FileOutputStream(target);
            try {
                byte[] buffer = new byte[65536];
                int read;
                while ((read = in.read(buffer)) > 0) {
                    out.write(buffer, 0, read);
                    received += read;
                    long now = System.currentTimeMillis();
                    if (now - lastEmit > 220) {
                        lastEmit = now;
                        int percent = total > 0 ? (int) Math.min(100, received * 100 / total) : 0;
                        emitHelper("progress", percent, received, total, "Lade Apps2Samsung …");
                    }
                }
                out.flush();
            } finally {
                try { out.close(); } catch (IOException ignored) { }
                try { in.close(); } catch (IOException ignored) { }
                connection.disconnect();
            }
            return;
        }
        throw new IOException("Zu viele Weiterleitungen.");
    }

    private void launchInstaller(final File apk) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                        && !getPackageManager().canRequestPackageInstalls()) {
                    pendingInstallApk = apk;
                    emitHelper("permission", 100, apk.length(), apk.length(),
                            "Bitte Installation unbekannter Apps für RoomDeck erlauben.");
                    try {
                        Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                Uri.parse("package:" + getPackageName()));
                        startActivity(settings);
                    } catch (Exception e) {
                        emitHelper("error", 100, apk.length(), apk.length(),
                                "Die Android-Einstellung konnte nicht geöffnet werden. Erlaube die Installation in den App-Einstellungen.");
                    }
                    return;
                }
                pendingInstallApk = null;
                Uri uri = ExportProvider.uriForHelper(apk.getName());
                Intent install = new Intent(Intent.ACTION_VIEW);
                install.setDataAndType(uri, "application/vnd.android.package-archive");
                install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                install.setClipData(ClipData.newRawUri("Apps2Samsung", uri));
                try {
                    startActivity(install);
                    emitHelper("installer", 100, apk.length(), apk.length(),
                            "Android fragt jetzt, ob Apps2Samsung installiert werden darf.");
                } catch (Exception e) {
                    emitHelper("error", 100, apk.length(), apk.length(),
                            "Der Installationsdialog konnte nicht geöffnet werden: " + e.getMessage());
                }
            }
        });
    }

    // ---------------------------------------------------------------------
    // JavaScript bridge
    // ---------------------------------------------------------------------
    private class Bridge {
        @JavascriptInterface
        public String getNetworkInfo() {
            return networkInfoJson();
        }

        @JavascriptInterface
        public boolean copyText(String text) {
            try {
                ClipboardManager clipboard = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (clipboard == null) return false;
                clipboard.setPrimaryClip(ClipData.newPlainText("RoomDeck", text == null ? "" : text));
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean openUrl(String url) {
            try {
                Uri uri = Uri.parse(url);
                String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
                if (!"http".equals(scheme) && !"https".equals(scheme)) return false;
                Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                intent.addCategory(Intent.CATEGORY_BROWSABLE);
                startActivity(intent);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean isHelperInstalled() {
            try {
                getPackageManager().getPackageInfo(HELPER_PACKAGE, 0);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public String helperVersion() {
            try {
                return getPackageManager().getPackageInfo(HELPER_PACKAGE, 0).versionName;
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public boolean openHelper() {
            try {
                Intent launch = getPackageManager().getLaunchIntentForPackage(HELPER_PACKAGE);
                if (launch == null) return false;
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(launch);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean openApps2SamsungSource() {
            try {
                String target = "apps2samsung://source?url=" + Uri.encode(COUCHTV_WGT_URL);
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(target));
                intent.addCategory(Intent.CATEGORY_BROWSABLE);
                startActivity(intent);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void downloadHelper() {
            if (helperDownloadRunning) return;
            helperDownloadRunning = true;
            new Thread(new Runnable() {
                @Override
                public void run() {
                    File dir = new File(getFilesDir(), "helper");
                    File part = new File(dir, HELPER_FILE + ".part");
                    try {
                        if (!dir.exists() && !dir.mkdirs()) throw new IOException("Ordner konnte nicht angelegt werden.");
                        File apk = new File(dir, HELPER_FILE);
                        boolean cached = apk.exists() && HELPER_SHA256.equalsIgnoreCase(sha256Hex(apk));
                        if (!cached) {
                            if (part.exists()) part.delete();
                            emitHelper("progress", 0, 0, 0, "Lade Apps2Samsung …");
                            downloadToFile(HELPER_URL, part);
                            emitHelper("progress", 100, part.length(), part.length(), "Prüfe Datei …");
                            String sha = sha256Hex(part);
                            if (!HELPER_SHA256.equalsIgnoreCase(sha)) {
                                throw new IOException("Die Prüfsumme stimmt nicht. Die Datei wurde verworfen.");
                            }
                            if (apk.exists()) apk.delete();
                            if (!part.renameTo(apk)) throw new IOException("Datei konnte nicht gespeichert werden.");
                        } else {
                            emitHelper("progress", 100, apk.length(), apk.length(), "Bereits geladen.");
                        }
                        emitHelper("ready", 100, apk.length(), apk.length(), "Datei geprüft.");
                        launchInstaller(apk);
                    } catch (Exception e) {
                        try { if (part.exists()) part.delete(); } catch (Exception ignored) { /* Aufräumen optional */ }
                        String message;
                        if (e instanceof UnknownHostException) {
                            message = "Keine Internetverbindung. Prüfe WLAN oder mobile Daten und versuche es noch einmal.";
                        } else if (e instanceof SocketTimeoutException) {
                            message = "Zeitüberschreitung beim Download. Versuche es noch einmal.";
                        } else {
                            message = e.getMessage() == null ? "Download fehlgeschlagen." : e.getMessage();
                        }
                        emitHelper("error", 0, 0, 0, message);
                    } finally {
                        helperDownloadRunning = false;
                    }
                }
            }, "RoomDeckHelperDownload").start();
        }

        @JavascriptInterface
        public String saveDesign(String json, String filename) {
            String safe = safeName(filename);
            byte[] data = (json == null ? "{}" : json).getBytes(StandardCharsets.UTF_8);
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, safe);
                    values.put(MediaStore.Downloads.MIME_TYPE, "application/json");
                    values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/RoomDeck");
                    values.put(MediaStore.Downloads.IS_PENDING, 1);
                    Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) return "";
                    OutputStream out = null;
                    try {
                        out = getContentResolver().openOutputStream(uri);
                        if (out == null) {
                            getContentResolver().delete(uri, null, null);
                            return "";
                        }
                        out.write(data);
                        out.flush();
                    } catch (Exception writeError) {
                        try { getContentResolver().delete(uri, null, null); } catch (Exception ignored) { /* Aufräumen optional */ }
                        throw writeError;
                    } finally {
                        if (out != null) {
                            try { out.close(); } catch (IOException closeError) {
                                Log.w(TAG, "Download file close failed", closeError);
                            }
                        }
                    }
                    values.clear();
                    values.put(MediaStore.Downloads.IS_PENDING, 0);
                    getContentResolver().update(uri, values, null, null);
                    return "Downloads/RoomDeck/" + safe;
                }
                File dir = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "RoomDeck");
                File file = new File(dir, safe);
                writeBytes(file, data);
                return file.getAbsolutePath();
            } catch (Exception e) {
                Log.w(TAG, "saveDesign failed", e);
                return "";
            }
        }

        @JavascriptInterface
        public boolean shareDesign(String json, String filename, String title) {
            try {
                File dir = new File(getCacheDir(), "exports");
                if (!dir.exists() && !dir.mkdirs()) return false;
                final String safe = safeName(filename);
                File file = new File(dir, safe);
                writeBytes(file, (json == null ? "{}" : json).getBytes(StandardCharsets.UTF_8));
                final Uri uri = ExportProvider.uriForExport(safe);
                final String subject = title == null || title.isEmpty() ? "Game Room Design" : title;
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        Intent send = new Intent(Intent.ACTION_SEND);
                        send.setType("application/json");
                        send.putExtra(Intent.EXTRA_STREAM, uri);
                        send.putExtra(Intent.EXTRA_SUBJECT, subject);
                        send.putExtra(Intent.EXTRA_TITLE, subject);
                        send.setClipData(ClipData.newUri(getContentResolver(), safe, uri));
                        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        Intent chooser = Intent.createChooser(send, subject);
                        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        try {
                            startActivity(chooser);
                        } catch (Exception e) {
                            JSONObject payload = new JSONObject();
                            try {
                                payload.put("type", "share_error");
                                payload.put("message", "Teilen konnte nicht geöffnet werden.");
                            } catch (Exception ignored) { }
                            emitEvent(payload);
                        }
                    }
                });
                return true;
            } catch (Exception e) {
                Log.w(TAG, "shareDesign failed", e);
                return false;
            }
        }

        @JavascriptInterface
        public void vibrate(int milliseconds) {
            int duration = Math.max(1, Math.min(80, milliseconds));
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    VibratorManager manager = (VibratorManager) getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                    if (manager != null) manager.getDefaultVibrator().vibrate(
                            VibrationEffect.createOneShot(duration, VibrationEffect.DEFAULT_AMPLITUDE));
                } else {
                    Vibrator vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                    if (vibrator != null) vibrator.vibrate(
                            VibrationEffect.createOneShot(duration, VibrationEffect.DEFAULT_AMPLITUDE));
                }
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public boolean setKeepScreenOn(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Window window = getWindow();
                    if (window == null) return;
                    if (on) {
                        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    } else {
                        window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    }
                }
            });
            return true;
        }

        @JavascriptInterface
        public String getAppInfo() {
            String version = appVersion;
            try {
                version = getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            } catch (Exception ignored) { /* Fallback: beim Start gelesene Version */ }
            try {
                JSONObject info = new JSONObject();
                info.put("version", version);
                info.put("package", getPackageName());
                info.put("sdk", Build.VERSION.SDK_INT);
                info.put("native", true);
                return info.toString();
            } catch (Exception e) {
                return "{\"version\":\"" + appVersion + "\",\"native\":true}";
            }
        }
    }
}
