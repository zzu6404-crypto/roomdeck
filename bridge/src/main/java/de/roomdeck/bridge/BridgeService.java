package de.roomdeck.bridge;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;

import java.util.List;
import java.util.Locale;
import java.util.concurrent.LinkedBlockingQueue;

/**
 * Foreground service: keeps the bridge alive while the app is not on screen.
 * Two threads:
 *  - poller: polls the ntfy topic for chat commands from the assistant
 *  - worker: executes commands on the TV (WebSocket keys, REST app launch, Wake-on-LAN)
 *    and publishes a short RDACK back to the topic.
 */
public class BridgeService extends Service {
    private static final String CHANNEL = "bridge";
    private static final int NOTIF_ID = 1;
    private static volatile BridgeService instance;

    private final LinkedBlockingQueue<String> tasks = new LinkedBlockingQueue<>();
    private volatile boolean running = true;
    private volatile String activeTopic = null;
    private Thread cameraThread;
    private volatile TvLink link;
    private Thread poller;
    private Thread worker;

    public static void submit(String task) {
        BridgeService s = instance;
        if (s != null) s.tasks.offer(task);
    }

    public static boolean isRunning() {
        return instance != null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        BridgeState.load(this);
        StudioStore.load(this);
        startLanServer();
        createChannel();
        startForeground(NOTIF_ID, buildNotification());
        running = true;
        if (!BridgeState.tvIp.isEmpty()) tasks.offer("local:connect");
        poller = new Thread(new Runnable() { public void run() { relayLoop(); } }, "Bridge-poll");
        poller.setDaemon(true);
        poller.start();
        cameraThread = new Thread(new Runnable() { public void run() { cameraLoop(); } }, "Bridge-camera");
        cameraThread.setDaemon(true);
        cameraThread.start();
        worker = new Thread(new Runnable() { public void run() { workLoop(); } }, "Bridge-work");
        worker.setDaemon(true);
        worker.start();
    }

    /** Serves the design JSON and images to RoomDeck TV on the same WLAN. */
    private void startLanServer() {
        try {
            if (!LanServer.isRunning()) {
                boolean ok = LanServer.start(StudioStore.imageDir(), LanServer.DEFAULT_PORT, new LanServer.DesignProvider() {
                    public String designJson() { return StudioStore.design(); }
                });
                if (!ok) BridgeState.addLog("WLAN-Server konnte nicht starten");
            }
        } catch (Exception e) {
            BridgeState.addLog("WLAN-Server: " + TvLink.shortErr(e));
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "STOP".equals(intent.getAction())) {
            stopSelf();
            return START_NOT_STICKY;
        }
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        running = false;
        instance = null;
        closeLink();
        if (poller != null) poller.interrupt();
        if (worker != null) worker.interrupt();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    // ------------------------------------------------------------------
    // Notification
    // ------------------------------------------------------------------
    private void createChannel() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "RoomDeck Studio", NotificationManager.IMPORTANCE_LOW);
        ch.setDescription("Zeigt an, dass RoomDeck Studio Chat-Befehle empfängt und die TV-App versorgt.");
        ch.setShowBadge(false);
        nm.createNotificationChannel(ch);
    }

    private Notification buildNotification() {
        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat_bridge)
                .setContentTitle("RoomDeck Studio ist bereit")
                .setContentText("Fernbedienung, TV-Design und Chat-Kanal aktiv")
                .setContentIntent(pi)
                .setOngoing(true)
                .setShowWhen(false)
                .build();
    }

    // ------------------------------------------------------------------
    // Chat link (ntfy)
    // ------------------------------------------------------------------
    /** One thread: live stream first, polling as fallback. Survives network drops and topic changes. */
    private void relayLoop() {
        while (running) {
            String topic = BridgeState.topic();
            activeTopic = topic;
            final int[] fails = {0};
            try {
                String since = BridgeState.relaySince;
                if (since == null || since.isEmpty()) since = "1m";
                BridgeState.relayMode = "live";
                BridgeState.relayDetail = "Stream wird verbunden";
                NtfyStream.run(Ntfy.BASE, topic, since, 0, new NtfyStream.Handler() {
                    public void onMessage(Ntfy.Message m) {
                        BridgeState.relayOk = true;
                        BridgeState.relayDetail = "Live verbunden";
                        fails[0] = 0;
                        BridgeState.saveSince(m.id);
                        if ("message".equals(m.event) && !m.message.isEmpty()) tasks.offer(m.message);
                    }
                    public boolean keepGoing() { return running && topic.equals(activeTopic); }
                });
            } catch (Exception e) {
                BridgeState.relayOk = false;
                BridgeState.relayDetail = "Stream: " + TvLink.shortErr(e);
                fails[0]++;
            }
            if (!running) return;
            if (!topic.equals(activeTopic)) continue;   // new code: reconnect at once
            // Fallback while the live stream is not available: poll every couple of seconds.
            BridgeState.relayMode = "poll";
            BridgeState.relayDetail = "Abfrage läuft";
            long end = System.currentTimeMillis() + (fails[0] < 5 ? 15000 : 45000);
            while (running && topic.equals(activeTopic) && System.currentTimeMillis() < end) {
                try {
                    String since = BridgeState.relaySince;
                    if (since == null || since.isEmpty()) since = "1m";
                    List<Ntfy.Message> msgs = Ntfy.poll(Ntfy.BASE, topic, since, 3000);
                    BridgeState.relayOk = true;
                    BridgeState.relayDetail = "Abfrage OK";
                    boolean got = false;
                    for (Ntfy.Message m : msgs) {
                        if (!m.id.isEmpty()) BridgeState.saveSince(m.id);
                        if ("message".equals(m.event) && !m.message.isEmpty()) {
                            tasks.offer(m.message);
                            got = true;
                        }
                    }
                    if (!got) Thread.sleep(2000);
                } catch (InterruptedException e) {
                    return;
                } catch (Exception e) {
                    BridgeState.relayOk = false;
                    BridgeState.relayDetail = "Abfrage: " + TvLink.shortErr(e);
                    try { Thread.sleep(5000); } catch (InterruptedException ie) { return; }
                }
            }
        }
    }

    // ------------------------------------------------------------------
    // Worker
    // ------------------------------------------------------------------
    private void workLoop() {
        while (running) {
            String task;
            try {
                task = tasks.take();
            } catch (InterruptedException e) {
                return;
            }
            try {
                handle(task);
            } catch (Exception e) {
                BridgeState.addLog("Fehler: " + TvLink.shortErr(e));
            }
        }
    }

    private void handle(String task) {
        if (task == null) return;
        task = task.trim();
        if (task.isEmpty()) return;

        if (task.startsWith("local:")) {
            String rest = task.substring(6);
            if (rest.equals("reconnect")) {
                return;
            }
            if (rest.equals("connect")) {
                ensureLink(60000);
            } else if (rest.equals("disconnect")) {
                closeLink();
                setWs(BridgeState.WS_OFF, "Getrennt");
            } else if (rest.startsWith("app:")) {
                String arg = rest.substring(4);
                String used = launchAppByName(arg);
                BridgeState.addLog(used.isEmpty() ? "App konnte nicht geöffnet werden: " + arg : "App geöffnet: " + arg);
            } else if (rest.equals("mclick")) {
                if (ensureLink(25000)) {
                    try {
                        link.send(TvProtocol.mouseClickMessage(-1, -1));
                        BridgeState.addLog("Maus-Klick");
                    } catch (Exception e) {
                        closeLink();
                        setWs(BridgeState.WS_ERROR, "Senden fehlgeschlagen");
                    }
                }
            } else if (rest.equals("tvapps")) {
                StudioStore.tvAppsJson = "";
                StudioStore.tvAppsBusy = true;
                StudioStore.tvAppsMsg = "Suche Apps auf dem Fernseher …";
                if (!ensureLink(25000)) {
                    StudioStore.tvAppsBusy = false;
                    StudioStore.tvAppsMsg = "Keine Verbindung zum Fernseher: " + BridgeState.wsDetail;
                    return;
                }
                try {
                    link.send(TvProtocol.appsListMessage());
                } catch (Exception e) {
                    closeLink();
                    StudioStore.tvAppsBusy = false;
                    StudioStore.tvAppsMsg = "Senden fehlgeschlagen – bitte nochmal probieren.";
                    return;
                }
                Thread watch = new Thread(new Runnable() {
                    public void run() {
                        try { Thread.sleep(7000); } catch (InterruptedException e) { return; }
                        if (StudioStore.tvAppsBusy) {
                            StudioStore.tvAppsBusy = false;
                            StudioStore.tvAppsMsg = "Der Fernseher hat die App-Liste nicht geschickt (geht nur bei älteren Tizen-Geräten). App-ID von Hand eintragen.";
                            BridgeState.addLog("TV-Apps: keine Antwort vom Fernseher");
                        }
                    }
                }, "Studio-tvapps");
                watch.setDaemon(true);
                watch.start();
            } else if (rest.startsWith("key:")) {
                String kc = TvProtocol.keyCode(rest.substring(4));
                if (kc == null) return;
                if (ensureLink(25000)) {
                    try {
                        link.send(TvProtocol.keyMessage(kc));
                        BridgeState.addLog("Taste " + kc);
                    } catch (Exception e) {
                        closeLink();
                        setWs(BridgeState.WS_ERROR, "Senden fehlgeschlagen");
                    }
                }
            }
            return;
        }

        if (!task.startsWith("#")) return;
        int sp = task.indexOf(' ');
        if (sp < 2) return;
        long seq;
        try {
            seq = Long.parseLong(task.substring(1, sp));
        } catch (Exception e) {
            return;
        }
        String line = task.substring(sp + 1).trim();
        if (line.startsWith("RDACK")) return;   // our own answer or a test ping: never a command
        if (seq <= BridgeState.lastSeq) return;   // replay guard: every command runs at most once
        BridgeState.saveSeq(seq);

        if (line.isEmpty()) {
            ack(seq, false, "Leerer Befehl");
            return;
        }
        int s2 = line.indexOf(' ');
        String cmd = (s2 < 0 ? line : line.substring(0, s2)).toLowerCase(Locale.ROOT);
        String arg = s2 < 0 ? "" : line.substring(s2 + 1).trim();
        BridgeState.addLog("Chat: " + line);

        switch (cmd) {
            case "key":
            case "press":
            case "drueck":
            case "drück": {
                String code = TvProtocol.keyCode(arg);
                if (code == null) ack(seq, false, "Unbekannte Taste: " + arg);
                else ackKey(seq, code);
                break;
            }
            case "app":
            case "open":
            case "oeffne":
            case "öffne":
            case "start":
            case "launch": {
                openApp(seq, arg);
                break;
            }
            case "text":
            case "type":
            case "input":
            case "say":
            case "tippe":
            case "schreib": {
                if (arg.isEmpty()) { ack(seq, false, "Kein Text angegeben"); break; }
                if (!ensureLink(25000)) { ack(seq, false, "Keine Verbindung: " + BridgeState.wsDetail); break; }
                try {
                    link.send(TvProtocol.textMessage(arg));
                    link.send(TvProtocol.textEndMessage());
                    ack(seq, true, "Text gesendet");
                } catch (Exception e) {
                    closeLink();
                    ack(seq, false, "Senden fehlgeschlagen");
                }
                break;
            }
            case "wake":
            case "on":
            case "an":
            case "einschalten":
            case "aufwachen": {
                boolean ok = SamsungRest.wakeOnLan(BridgeState.tvMac, BridgeState.tvIp);
                ack(seq, ok, ok ? "Aufwach-Paket gesendet" : "Keine MAC-Adresse bekannt – den TV zuerst einmal verbinden");
                break;
            }
            case "off":
            case "aus":
            case "poweroff":
            case "ausschalten": {
                ackKey(seq, "KEY_POWER");
                break;
            }
            case "mouse":
            case "maus":
            case "move":
            case "zeiger": {
                int[] xy = twoInts(arg);
                if (xy == null) { ack(seq, false, "Maus: mouse x y, z. B. mouse 640 360"); break; }
                if (!ensureLink(25000)) { ack(seq, false, "Keine Verbindung: " + BridgeState.wsDetail); break; }
                try {
                    link.send(TvProtocol.mouseMoveMessage(xy[0], xy[1]));
                    ack(seq, true, "Maus " + xy[0] + "," + xy[1]);
                } catch (Exception e) {
                    closeLink();
                    ack(seq, false, "Maus fehlgeschlagen: " + TvLink.shortErr(e));
                }
                break;
            }
            case "click":
            case "klick": {
                int[] xy = twoInts(arg);
                if (!ensureLink(25000)) { ack(seq, false, "Keine Verbindung: " + BridgeState.wsDetail); break; }
                try {
                    if (xy != null) link.send(TvProtocol.mouseMoveMessage(xy[0], xy[1]));
                    link.send(TvProtocol.mouseClickMessage(xy == null ? -1 : xy[0], xy == null ? -1 : xy[1]));
                    ack(seq, true, xy == null ? "Klick" : "Klick " + xy[0] + "," + xy[1]);
                } catch (Exception e) {
                    closeLink();
                    ack(seq, false, "Klick fehlgeschlagen: " + TvLink.shortErr(e));
                }
                break;
            }
            case "photo":
            case "foto":
            case "kamera":
            case "view": {
                byte[] jpg;
                try {
                    jpg = CameraView.grab();
                } catch (Exception e) {
                    ack(seq, false, "Kamera: " + TvLink.shortErr(e));
                    break;
                }
                String url = Ntfy.publishImage(Ntfy.BASE, BridgeState.topic(), jpg, "tv.jpg");
                if (url.isEmpty()) ack(seq, false, "Foto konnte nicht hochgeladen werden");
                else ack(seq, true, "foto " + url);
                break;
            }
            case "reconnect": {
                closeLink();
                boolean ok = ensureLink(30000);
                ack(seq, ok, ok ? "Verbunden mit " + tvLabel() : BridgeState.wsDetail);
                break;
            }
            case "status": {
                boolean connected = link != null && link.isOpen();
                ack(seq, true, "tv=" + (BridgeState.tvName.isEmpty() ? "?" : BridgeState.tvName)
                        + "; ip=" + (BridgeState.tvIp.isEmpty() ? "-" : BridgeState.tvIp)
                        + "; ws=" + (connected ? "1" : "0")
                        + "; power=" + (BridgeState.power.isEmpty() ? "?" : BridgeState.power)
                        + "; tv_online=" + (BridgeState.ws == BridgeState.WS_CONNECTED || connected ? "1" : "0")
                        + "; relay=1");
                break;
            }
            default: {
                String code = TvProtocol.keyCode(cmd);
                if (code != null) ackKey(seq, code);
                else ack(seq, false, "Unbekannter Befehl: " + cmd);
            }
        }
    }

    /** "x y" or "x,y" to two numbers, or null. */
    private static int[] twoInts(String s) {
        if (s == null) return null;
        String[] p = s.trim().split("[\\s,;]+");
        if (p.length < 2) return null;
        try {
            return new int[]{Integer.parseInt(p[0]), Integer.parseInt(p[1])};
        } catch (Exception e) {
            return null;
        }
    }

    /** Camera view: while switched on in the app, send a photo of the TV to the chat every ~5 s. */
    private void cameraLoop() {
        while (running) {
            try {
                if (!BridgeState.cameraOn) { Thread.sleep(700); continue; }
                try {
                    byte[] jpg = CameraView.grab();
                    String url = Ntfy.publishImage(Ntfy.BASE, BridgeState.topic(), jpg, "tv.jpg");
                    if (url.isEmpty()) {
                        BridgeState.cameraMsg = "Hochladen fehlgeschlagen";
                    } else {
                        BridgeState.cameraMsg = "Kamera-Blick an: Fotos gehen in den Chat";
                        Ntfy.publish(Ntfy.BASE, BridgeState.topic(), "RDACK 0 OK foto " + url);
                    }
                } catch (Exception e) {
                    BridgeState.cameraMsg = "Kamera: " + TvLink.shortErr(e) + " (App offen lassen)";
                    BridgeState.cameraOn = false;
                    BridgeState.addLog(BridgeState.cameraMsg);
                }
                Thread.sleep(5000);
            } catch (InterruptedException ie) {
                return;
            }
        }
    }

    private void ackKey(long seq, String code) {
        if (!ensureLink(25000)) {
            ack(seq, false, "Keine Verbindung: " + BridgeState.wsDetail);
            return;
        }
        try {
            link.send(TvProtocol.keyMessage(code));
            ack(seq, true, "Taste " + code + " gesendet");
        } catch (Exception e) {
            closeLink();
            ack(seq, false, "Senden fehlgeschlagen – bitte nochmal probieren");
        }
    }

    private void openApp(long seq, String arg) {
        List<String> ids = TvProtocol.appIds(arg);
        if (ids.isEmpty()) {
            ack(seq, false, "App unbekannt: " + arg);
            return;
        }
        String used = launchAppByName(arg);
        if (!used.isEmpty()) ack(seq, true, "App geöffnet: " + arg + " (" + used + ")");
        else ack(seq, false, "App konnte nicht geöffnet werden" + (BridgeState.wsDetail.isEmpty() ? "" : ": " + BridgeState.wsDetail));
    }

    /** REST first (POST /api/v2/applications/:id), then the remote channel's ed.apps.launch. Returns the id used, or "". */
    private String launchAppByName(String arg) {
        List<String> ids = TvProtocol.appIds(arg);
        if (ids.isEmpty()) return "";
        for (String id : ids) {
            if (SamsungRest.launchApp(BridgeState.tvIp, id)) return id;
        }
        if (ensureLink(12000)) {
            for (String id : ids) {
                try {
                    link.send(TvProtocol.launchMessage(id));
                    return id;
                } catch (Exception e) {
                    break;
                }
            }
        }
        return "";
    }

    private void ack(long seq, boolean ok, String detail) {
        String d = detail == null ? "" : detail.replace('\n', ' ').replace('\r', ' ').trim();
        Ntfy.publish(Ntfy.BASE, BridgeState.topic(), "RDACK " + seq + (ok ? " OK " : " ERR ") + d);
        BridgeState.addLog("Antwort: " + (ok ? "OK" : "FEHLER") + " " + d);
    }

    // ------------------------------------------------------------------
    // TV connection
    // ------------------------------------------------------------------
    private String tvLabel() {
        if (!BridgeState.tvName.isEmpty()) return BridgeState.tvName;
        return BridgeState.tvIp;
    }

    private synchronized void setWs(int state, String detail) {
        BridgeState.ws = state;
        BridgeState.wsDetail = detail == null ? "" : detail;
    }

    private synchronized void onLinkClosed(TvLink l, String reason) {
        if (link == l) {
            link = null;
            if (running) setWs(BridgeState.WS_ERROR, "TV-Verbindung beendet: " + reason);
        }
    }

    private TvLink connectOnce(String ip, String token, boolean secure, int port, int allowMs, String[] err, String[] kind) {
        final TvLink l = new TvLink();
        TvLink.Listener lis = new TvLink.Listener() {
            public void onText(String message) {
                if (message != null && message.indexOf("ed.installedApp.get") >= 0 && StudioStore.tvAppsBusy) {
                    String apps = TvApps.parseInstalledApps(message);
                    if (!apps.isEmpty()) {
                        int n = TvApps.count(apps);
                        StudioStore.tvAppsJson = apps;
                        StudioStore.tvAppsBusy = false;
                        StudioStore.tvAppsMsg = n + " Apps auf dem Fernseher gefunden.";
                        BridgeState.addLog("TV-Apps geladen: " + n);
                    }
                }
            }
            public void onClosed(String reason) { onLinkClosed(l, reason); }
        };
        TvLink.Result r = l.connect(ip, port, secure, TvProtocol.remotePath(TvProtocol.APP_NAME, token), allowMs, lis);
        if (r.ok) return l;
        err[0] = r.error;
        kind[0] = r.kind;
        return null;
    }

    /** Opens the remote channel if needed. Waits for the "Allow" prompt on the TV when no token is known. */
    private synchronized boolean ensureLink(int allowMs) {
        if (link != null && link.isOpen()) return true;
        String ip = BridgeState.tvIp;
        if (ip == null || ip.isEmpty()) {
            setWs(BridgeState.WS_ERROR, "Kein Fernseher eingetragen");
            return false;
        }
        String token = BridgeState.token(ip);
        if (token.isEmpty()) setWs(BridgeState.WS_WAITING, "Wartet auf „Zulassen“ am TV …");
        else setWs(BridgeState.WS_CONNECTING, "Verbinde mit " + ip + " …");
        String[] err = new String[1];
        String[] kind = new String[1];
        TvLink l = connectOnce(ip, token, true, 8002, allowMs, err, kind);
        if (l == null && "connect".equals(kind[0])) {
            // Very old TVs (2016/2017) only speak plain WebSocket on 8001.
            l = connectOnce(ip, token, false, 8001, allowMs, err, kind);
        }
        if (l == null) {
            boolean waiting = "timeout".equals(kind[0]);
            setWs(waiting ? BridgeState.WS_WAITING : BridgeState.WS_ERROR, err[0]);
            BridgeState.addLog("TV: " + err[0]);
            return false;
        }
        link = l;
        if (l.token != null && !l.token.isEmpty()) BridgeState.saveToken(ip, l.token);
        setWs(BridgeState.WS_CONNECTED, "Verbunden");
        BridgeState.addLog("TV verbunden (" + ip + ")");
        readInfo(ip);
        return true;
    }

    private synchronized void closeLink() {
        TvLink l = link;
        link = null;
        if (l != null) l.close();
    }

    /** Reads name, model, MAC and power state from GET /api/v2/ (no pairing needed). */
    private void readInfo(String ip) {
        try {
            String body = SamsungRest.get("http://" + ip + ":8001/api/v2/", 3000);
            if (body == null) return;
            String name = Json.str(body, "name");
            String model = Json.str(body, "modelName");
            String mac = Json.str(body, "wifiMac");
            String ps = Json.str(body, "PowerState");
            if (name != null && !name.isEmpty()) BridgeState.tvName = name;
            if (model != null) BridgeState.tvModel = model;
            if (mac != null && !mac.isEmpty()) BridgeState.tvMac = mac;
            if (ps != null) BridgeState.power = ps;
            BridgeState.saveTv();
        } catch (Exception ignored) { }
    }
}
