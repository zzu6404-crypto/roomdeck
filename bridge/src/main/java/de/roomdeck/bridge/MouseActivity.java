package de.roomdeck.bridge;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.util.Locale;

/**
 * "Maus": the TV is controlled directly from this phone, without chat and without ntfy.
 *
 * Touchpad: a finger on the pad moves the pointer on the TV, a tap clicks, a two-finger swipe scrolls.
 * A real mouse or touchpad plugged into the phone works as well; an Android-TV remote
 * (d-pad, colour buttons, volume, media keys) is mapped to the matching TV keys.
 * The background service is not needed here: the app sends IP packets straight to the TV.
 */
public class MouseActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + APP_HOST + "/assets/mouse.html";
    /** Move events closer together than this are dropped (keeps the TV pointer smooth). */
    private static final long MOVE_GAP_MS = 25;

    private WebView pad;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private int outW = 1920, outH = 1080;          // TV picture size in pixels (the page reports it)
    private float density = 3f;
    private int lastOutX = -1, lastOutY = -1;
    private float lastTouchX, lastTouchY;
    private long lastDotAt;
    // touchpad gesture state (device pixels)
    private float downX, downY, lastX, lastY;
    private boolean moved, multiTouch, swiped;
    private long downAt, lastMoveAt, lastKeyAt;
    // real mouse / Android-TV remote
    private boolean fwdMouse, mouseSeen, hintGone;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        density = getResources().getDisplayMetrics().density;

        String ip = BridgeState.loadIp(this);
        String topic = BridgeState.loadTopic(this);
        pad = new WebView(this);
        pad.setBackgroundColor(0xFF0D1811);
        pad.setFocusable(true);
        pad.setFocusableInTouchMode(true);
        WebSettings s = pad.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(false);
        pad.addJavascriptInterface(new Pad(), "AndroidPad");
        String pageHtml;
        try { pageHtml = MousePage.read(getAssets().open("www/mouse.html")); } catch (Exception e) { pageHtml = MousePage.fallback("Die Maus-Seite fehlt in der App."); }
        pad.loadDataWithBaseURL(START_URL, pageHtml, "text/html", "utf-8", START_URL);
        pad.setWebViewClient(new android.webkit.WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, android.webkit.WebResourceRequest request) {
                pageJs("window.PAD && PAD.setup && PAD.setup()");
                return true;
            }
        });
        pad.setWebViewClient(new android.webkit.WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, android.webkit.WebResourceRequest request) {
                pageJs("PAD.setup()");   // links on the page only open the in-app mouse page
                return true;
            }
        });

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF0D1811);
        root.addView(pad, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                int l, t, r, b;
                if (Build.VERSION.SDK_INT >= 30) {
                    Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                            | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                    l = bars.left; t = bars.top; r = bars.right; b = bars.bottom;
                } else {
                    l = insets.getSystemWindowInsetLeft(); t = insets.getSystemWindowInsetTop();
                    r = insets.getSystemWindowInsetRight(); b = insets.getSystemWindowInsetBottom();
                }
                FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) pad.getLayoutParams();
                lp.setMargins(l, t, r, b);
                pad.setLayoutParams(lp);
                if (Build.VERSION.SDK_INT >= 30) return WindowInsets.CONSUMED;
                return insets.consumeSystemWindowInsets();
            }
        });
        setContentView(root);

        // Chat mode stays alive only when the user allows background work; the mouse works without it.
        int mode = 0;
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && !pm.isIgnoringBatteryOptimizations(getPackageName())) {
                Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                i.setData(Uri.parse("package:" + getPackageName()));
                startActivity(i);   // Android asks "Erlauben"
                mode = 3;
            }
        } catch (Exception ignored) { }
        tvJoin(mode);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (pad != null) pad.onResume();
        TvMouse.start(BridgeState.loadIp(this));
        ui.post(statusTick);
    }

    @Override
    protected void onPause() {
        if (pad != null) pad.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        ui.removeCallbacksAndMessages(null);
        TvMouse.stop();
        if (pad != null) {
            pad.removeJavascriptInterface("AndroidPad");
            pad.destroy();
        }
        pad = null;
        super.onDestroy();
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
    }

    @Override
    public void onBackPressed() {
        // Back on the TV, like the Zurück button; a long press closes only this page.
        if (SystemClock.uptimeMillis() - lastKeyAt < 600) {
            super.onBackPressed();
            return;
        }
        lastKeyAt = SystemClock.uptimeMillis();
        sendKey("back");
    }

    // ------------------------------------------------------------------
    // Page callbacks (mouse page: taps, clicks, buttons, own status)
    // ------------------------------------------------------------------
    private class Pad {
        @JavascriptInterface
        public void tap() { TvMouse.click(); }

        @JavascriptInterface
        public void key(String k) { sendKey(k); }

        @JavascriptInterface
        public void scroll(int dir) { if (dir != 0) TvMouse.scroll(dir); }

        @JavascriptInterface
        public void pageReady(int w, int h) {
            if (w >= 640 && h >= 360) { outW = w; outH = h; }
        }

        @JavascriptInterface
        public void openSettings() {
            ui.post(new Runnable() {
                public void run() {
                    try { startActivity(new Intent(MouseActivity.this, MainActivity.class)); } catch (Exception ignored) { }
                }
            });
        }

        @JavascriptInterface
        public void close() {
            ui.post(new Runnable() {
                public void run() { finish(); }
            });
        }
    }

    /** Places the pointer at a position on the touchpad (0..1) and sends it to the TV. */
    private void moveTo(float fx, float fy) {
        int x = Math.round(Math.max(0f, Math.min(1f, fx)) * (outW - 1));
        int y = Math.round(Math.max(0f, Math.min(1f, fy)) * (outH - 1));
        if (x == lastOutX && y == lastOutY) return;
        lastOutX = x; lastOutY = y;
        TvMouse.move(x, y);
    }

    // ------------------------------------------------------------------
    // Touchpad: one finger moves the pointer, a tap clicks, two-finger swipe scrolls
    // ------------------------------------------------------------------
    @Override
    public boolean dispatchTouchEvent(MotionEvent ev) {
        if (pad == null) return super.dispatchTouchEvent(ev);
        if (ev.getSource() != InputDevice.SOURCE_TOUCHSCREEN) {
            return super.dispatchTouchEvent(ev);   // buttons on the page come from WebView itself
        }
        // Only touches on the pad are gestures; the page's own buttons sit below it.
        int action = ev.getActionMasked();
        float padY = pad.getY();
        if (action == MotionEvent.ACTION_DOWN) {
            if (ev.getY() < padY) return super.dispatchTouchEvent(ev);
            downX = lastX = ev.getX(); downY = lastY = ev.getY();
            moved = false; multiTouch = false; swiped = false; downAt = SystemClock.uptimeMillis();
            return true;
        }
        if (action == MotionEvent.ACTION_POINTER_DOWN) {
            multiTouch = true;
            return true;
        }
        if (action == MotionEvent.ACTION_MOVE) {
            long now = SystemClock.uptimeMillis();
            float stepY = 0;
            for (int h = 0; h < ev.getHistorySize(); h++) {
                stepY += ev.getHistoricalY(0, h) - lastY;
                lastY = ev.getHistoricalY(0, h);
                lastX = ev.getHistoricalX(0, h);
            }
            stepY += ev.getY() - lastY;
            lastX = ev.getX(); lastY = ev.getY();
            if (multiTouch) {
                if (Math.abs(stepY) > density * 2) {
                    swiped = true;
                    TvMouse.scroll(stepY > 0 ? 1 : -1);
                }
                return true;
            }
            if (!moved && Math.hypot(lastX - downX, lastY - downY) > density * 12) moved = true;
            if (!moved) return true;
            lastTouchX = lastX; lastTouchY = lastY - padY;
            long dtDot = SystemClock.uptimeMillis() - lastDotAt;
            if (dtDot >= 45) {
                lastDotAt = SystemClock.uptimeMillis();
                pageJs("window.PAD && PAD.dot && PAD.dot(" + Math.round(lastTouchX) + "," + Math.round(lastTouchY) + ")");
            }
            if (lastMoveAt != 0 && now - lastMoveAt < MOVE_GAP_MS) return true;
            lastMoveAt = now;
            int pw = Math.max(1, pad.getWidth());
            int ph = Math.max(1, Math.round(pad.getHeight()));
            moveTo(lastTouchX / pw, lastTouchY / ph);
            return true;
        }
        if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_CANCEL) {
            long took = SystemClock.uptimeMillis() - downAt;
            if (moved && lastTouchX != 0) {
                // The last touch sample may have been skipped by the gap check: land there.
                moveTo(lastTouchX / Math.max(1, pad.getWidth()), lastTouchY / Math.max(1, Math.round(pad.getHeight())));
            }
            if (action == MotionEvent.ACTION_UP && !moved && !swiped && !multiTouch && took < 450) {
                TvMouse.click();
                pageJs("window.PAD && PAD.dot && PAD.dot(" + Math.round(lastX) + "," + Math.round(lastY - padY) + ",1)");
            }
            return true;
        }
        return true;
    }

    // ------------------------------------------------------------------
    // Real mouse / touchpad plugged in, and Android-TV remote (key events)
    // ------------------------------------------------------------------
    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent ev) {
        int source = ev.getSource();
        if ((source & InputDevice.SOURCE_MOUSE) == InputDevice.SOURCE_MOUSE
                && ev.getActionMasked() == MotionEvent.ACTION_HOVER_MOVE) {
            useMousePointer(ev);
            return true;
        }
        return super.dispatchGenericMotionEvent(ev);
    }

    private void useMousePointer(MotionEvent ev) {
        mouseSeen = true;
        int nx = (lastOutX < 0 ? outW / 2 : lastOutX) + Math.round(ev.getX() * 1.6f);
        int ny = (lastOutY < 0 ? outH / 2 : lastOutY) + Math.round(ev.getY() * 1.6f);
        nx = Math.max(0, Math.min(outW - 1, nx));
        ny = Math.max(0, Math.min(outH - 1, ny));
        if (nx != lastOutX || ny != lastOutY) {
            lastOutX = nx; lastOutY = ny;
            TvMouse.move(nx, ny);
        }
        float wheel = ev.getAxisValue(MotionEvent.AXIS_SCROLL);
        if (wheel != 0) TvMouse.scroll(wheel > 0 ? 1 : -1);
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent ev) {
        if (pad == null) return super.dispatchKeyEvent(ev);
        int kc = ev.getKeyCode();
        String mapped = mapKey(kc);
        if (mapped == null) return super.dispatchKeyEvent(ev);
        if (ev.getAction() == KeyEvent.ACTION_DOWN) {
            int rep = ev.getRepeatCount();
            boolean dir = mapped.equals("up") || mapped.equals("down") || mapped.equals("left") || mapped.equals("right")
                    || mapped.equals("volup") || mapped.equals("voldown");
            if (rep > 0 && !dir) return true;   // no repeated clicks for OK, back, home …
            if (rep > 0 && rep % 2 != 0) return true;
            sendKey(mapped);
        }
        return true;
    }

    /** Android key code -> TV key name (TvProtocol.keyCode knows the rest). */
    private static String mapKey(int kc) {
        switch (kc) {
            case KeyEvent.KEYCODE_DPAD_UP: return "up";
            case KeyEvent.KEYCODE_DPAD_DOWN: return "down";
            case KeyEvent.KEYCODE_DPAD_LEFT: return "left";
            case KeyEvent.KEYCODE_DPAD_RIGHT: return "right";
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_NUMPAD_ENTER:
            case KeyEvent.KEYCODE_BUTTON_1: return "ok";
            case KeyEvent.KEYCODE_BACK:
            case KeyEvent.KEYCODE_ESCAPE: return "back";
            case KeyEvent.KEYCODE_HOME: return "home";
            case KeyEvent.KEYCODE_MEDIA_PLAY: return "play";
            case KeyEvent.KEYCODE_MEDIA_PAUSE: return "pause";
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: return "play";
            case KeyEvent.KEYCODE_MEDIA_STOP: return "stop";
            case KeyEvent.KEYCODE_MEDIA_NEXT: return "fast_forward";
            case KeyEvent.KEYCODE_MEDIA_PREVIOUS: return "rewind";
            case KeyEvent.KEYCODE_MEDIA_REWIND: return "rewind";
            case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD: return "fast_forward";
            case KeyEvent.KEYCODE_VOLUME_UP: return "volup";
            case KeyEvent.KEYCODE_VOLUME_DOWN: return "voldown";
            case KeyEvent.KEYCODE_VOLUME_MUTE: return "mute";
            case KeyEvent.KEYCODE_MENU: return "menu";
            case KeyEvent.KEYCODE_PROG_RED: return "red";
            case KeyEvent.KEYCODE_PROG_GREEN: return "green";
            case KeyEvent.KEYCODE_PROG_YELLOW: return "yellow";
            case KeyEvent.KEYCODE_PROG_BLUE: return "blue";
            default: return kc >= KeyEvent.KEYCODE_0 && kc <= KeyEvent.KEYCODE_9 ? String.valueOf(kc - KeyEvent.KEYCODE_0) : null;
        }
    }

    // ------------------------------------------------------------------
    // TV keys, status line, chat "join"
    // ------------------------------------------------------------------
    private void sendKey(String keyName) {
        if (keyName == null) return;
        final String code = TvProtocol.keyCode(keyName.toLowerCase(Locale.ROOT));
        if (code == null) return;
        final TvMouse.SamsungTv tv = TvMouse.tv();
        if (tv == null) return;
        new Thread(new Runnable() {
            public void run() {
                if (tv.ensure(15000)) {
                    try { tv.send(TvProtocol.keyMessage(code)); } catch (Exception ignored) { }
                }
                postStatus();
            }
        }, "Mouse-key").start();
    }

    private final Runnable statusTick = new Runnable() {
        public void run() {
            postStatus();
            if (!isFinishing()) ui.postDelayed(this, 500);
        }
    };

    private void postStatus() {
        final TvMouse.SamsungTv tv = TvMouse.tv();
        final String text = tv == null ? "Getrennt" : (tv.isConnected() ? "Verbunden mit " + tv.ip() : tv.state());
        final String err = TvMouse.lastError();
        final String heard = tv == null ? "" : tv.lastHeard();
        final String ip = BridgeState.loadIp(this);
        runOnUiThread(new Runnable() {
            public void run() {
                pageJs("window.PAD && PAD.status && PAD.status(" + jsStr(text) + "," + jsStr(err) + ","
                        + jsStr(heard) + "," + jsStr(ip) + ")");
            }
        });
    }

    private void pageJs(String js) {
        WebView w = pad;
        if (w == null) return;
        try { w.evaluateJavascript(js, null); } catch (Exception ignored) { }
    }

    /** Tells the chat channel (ntfy "join") that the app is there; the mouse itself needs no internet. */
    private void tvJoin(final int mode) {
        final String topic = BridgeState.loadTopic(this);
        new Thread(new Runnable() {
            public void run() {
                boolean ok = Ntfy.join(Ntfy.BASE, topic, "https://ntfy.sh/" + topic, "RoDeck-" + BridgeState.deviceName(), mode);
                if (!ok && mode == 0) {
                    runOnUiThread(new Runnable() {
                        public void run() {
                            Toast.makeText(MouseActivity.this, "Chat nicht erreichbar. Die Maus braucht kein Internet.", Toast.LENGTH_LONG).show();
                        }
                    });
                }
            }
        }, "Mouse-tvjoin").start();
    }

    private static String jsStr(String s) {
        StringBuilder b = new StringBuilder("\"");
        if (s != null) {
            for (int i = 0; i < s.length(); i++) {
                char c = s.charAt(i);
                if (c == '"' || c == '\\') b.append('\\').append(c);
                else if (c == '\n') b.append("\\n");
                else if (c == '\r') continue;
                else if (c < 32 || c == 0x2028 || c == 0x2029) b.append(' ');
                else b.append(c);
            }
        }
        return b.append('"').toString();
    }
}
