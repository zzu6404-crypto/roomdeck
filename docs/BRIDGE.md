# RoomDeck Bridge – Fernbedienung aus dem Chat

Stand: Version 1.0.3 (24.12.2026). Zweite App im selben Release wie RoomDeck.

RoomDeck Bridge macht das Handy zur Fernbedienung für den Samsung-TV. Der Assistent im Chat schickt Befehle an die App, die App schickt sie über das WLAN an den Fernseher. Kein USB-Kabel, kein Entwicklermodus, kein PC.

## So funktioniert es

1. **App öffnen.** Der Vordergrunddienst startet (Benachrichtigung „RoomDeck Bridge ist bereit“). Die App erzeugt einen zufälligen Chat-Code aus 10 Zeichen.
2. **Fernseher verbinden.** „Fernseher suchen“ schickt eine SSDP-Suchanfrage ins WLAN und fragt jede gefundene Adresse über `http://IP:8001/api/v2/` ab. Alternativ die IP von Hand eintippen (am TV: Einstellungen → Allgemein → Netzwerk → Netzwerkstatus).
3. **Koppeln.** Die App öffnet `wss://IP:8002/api/v2/channels/samsung.remote.control?name=…`. Der TV fragt einmal „Zulassen“; danach schickt er ein Token, das die App speichert. Beim nächsten Mal entfällt die Frage.
4. **Chat-Code.** Der Nutzer schickt den Code aus der App im Chat. Der Assistent benutzt das Thema `rdb-<code>` auf ntfy.sh.
5. **Befehl.** Der Assistent veröffentlicht z. B. `#1798106000000 key lauter` auf ntfy.sh. Die App hält eine offene Live-Verbindung zu `https://ntfy.sh/rdb-<code>/json?since=<id>` (Server-Stream, keine Abfrage), führt den Befehl am TV aus und veröffentlicht eine Antwort `RDACK <nr> OK …` oder `ERR …`.

## Chat-Sprache (was der Assistent sendet)

| Nachricht auf ntfy | Wirkung |
|---|---|
| `#<nr> key <name>` bzw. `#<nr> <name>` | Taste drücken. Namen: `up`, `down`, `left`, `right`, `ok`, `back`, `home`, `play`, `pause`, `stop`, `rewind`, `next`, `volup`/`lauter`, `voldown`/`leiser`, `mute`, `chup`, `chdown`, `menu`, `source`, `guide`, `info`, `exit`, `0`–`9`, `red`, `green`, `yellow`, `blue`, `channel_list`, auch rohe Codes wie `KEY_HOME` |
| `#<nr> app <name>` | App öffnen: `youtube`, `netflix`, `prime`, `disney+`, `apple tv`, `browser` oder eine rohe Tizen-ID |
| `#<nr> text <text>` | Text in ein offenes TV-Eingabefeld tippen (`SendInputString` + `SendInputEnd`) |
| `#<nr> wake` | Aufwach-Paket (Wake-on-LAN) an die MAC-Adresse aus `/api/v2/` |
| `#<nr> off` | `KEY_POWER` (schaltet den TV aus bzw. auf einer The Frame in den Art Mode) |
| `#<nr> status` | Kurze Auskunft: TV-Name, IP, WS verbunden, PowerState |
| `#<nr> reconnect` | Verbindung neu aufbauen |

`<nr>` ist eine fortlaufende Zahl (Zeitstempel in Millisekunden). Die App führt jede Nummer nur einmal aus und speichert die höchste in den Einstellungen. Nach einem Code-Wechsel fängt sie wieder bei null an.

**Antworten der App:** `RDACK <nr> OK <text>` oder `RDACK <nr> ERR <text>`. Die App schickt sie auf dasselbe Thema; der Assistent kann sie per `GET https://ntfy.sh/rdb-<code>/json?poll=1&since=<id>` lesen.

## Reverse Engineering: Was die Recherche ergeben hat

Vor dem Bau wurden Apps und Projekte untersucht, die dasselbe tun:

| Quelle | Was sie macht | Was für RoomDeck Bridge herausgezogen wurde |
|---|---|---|
| **Couch TV Bridge** (`Seagey/couch-tv`, MIT) – `bridge/samsung.py` | Steuert Samsung-TVs (Tasten, Tippen, Apps, Wake-on-LAN) | Tastenliste (`KEY_VOLUP`, `KEY_VOLDOWN`, `KEY_ENTER`, `KEY_RETURN`, `KEY_CHUP` …), Kopplungsablauf mit Token, Textnachricht, App-Start per REST **und** als WebSocket-Rückfall, Wake-on-LAN-Paket, Hilfs-Apps mit Tizen-IDs |
| **zapper** – `docs/research/tv-remote-protocols.md` | Protokollübersicht für viele TV-Systeme | Ports 8001 (HTTP/WS), 8002 (TLS-WS, selbstsigniert), 8080 (DIAL), 9197 (UPnP), SSDP `239.255.255.250:1900`, Jahre 2016/17 nur `ws://:8001`, Token nur bei 2018+ |
| **pkapteijn/samsungtv-rc** | PC-Fernbedienung für Samsung-TVs | Bestätigung des Nachrichtenformats `ms.remote.control` / `SendRemoteKey` |
| **TheFab21/ha-samsungtv-smart** – `WEBSOCKET_DECOMPILED.md`, `RPC_INTERNALS.md` | Aus dem TV-System ausgelesene Kanalübersicht | `SendInputString`/`SendInputEnd`, Aufbau von `ms.remote.control` |
| **SmartThings** (Samsung) | Offizielle App: TV fernbedienen | Cloud-Protokoll mit Samsung-Konto und OAuth – für RoomDeck Bridge zu schwer und nicht kostenlos ohne Konto; als Nutzererfahrung bestätigt es denselben lokalen Weg |
| **Apps2Samsung** (Open Source, GPL-3.0) | Installiert Tizen-Apps und hat eine eingebaute Fernbedienung | Kein Code übernommen. Bestätigt, dass eine Android-App den TV ohne Entwicklermodus fernbedienen kann; das APK wurde vorher schon im Projekt untersucht |

**Protokoll (Ergebnis):**

- Geräteinfo ohne Kopplung: `GET http://IP:8001/api/v2/` → `device.name`, `device.modelName`, `device.wifiMac`, `device.PowerState`, `device.TokenAuthSupport`.
- Remote-Kanal: `wss://IP:8002/api/v2/channels/samsung.remote.control?name=<base64(Name)>&token=<token>` (2016/17: `ws://IP:8001/…`). Der TV sendet `{"event":"ms.channel.connect","data":{"token":"…"}}` nach „Zulassen“; `ms.channel.unauthorized` heißt abgelehnt.
- Taste: `{"method":"ms.remote.control","params":{"Cmd":"Click","DataOfCmd":"KEY_VOLUP","Option":"false","TypeOfRemote":"SendRemoteKey"}}`.
- Text: `{"method":"ms.remote.control","params":{"Cmd":"<base64>","DataOfCmd":"base64","TypeOfRemote":"SendInputString"}}`, dann `SendInputEnd`.
- App: `POST http://IP:8001/api/v2/applications/<id>` (Antwort `true`), sonst `ms.channel.emit` mit `ed.apps.launch`.
- Power an: Wake-on-LAN-Magic-Paket an `255.255.255.255:9` und die TV-IP; der TV muss „Power On with Mobile“ erlauben.
- Push-Kanal: **ntfy.sh** (kostenlos, ohne Konto, offenes Protokoll: `POST /<topic>` und `GET /<topic>/json?poll=1&since=<id>`). Eine Gravity-Suche nach einem kostenlosen Relay ohne Konto fand kein anderes Angebot; ntfy passt, weil es öffentlich und ohne Schlüssel funktioniert.

## Technik

- **Paket:** `de.roomdeck.bridge`, eigenes APK `RoomDeck-Bridge-1.0.3.apk`, gleicher Signaturschlüssel wie RoomDeck (Updates können nebeneinander installiert werden).
- **Oberfläche:** WebView mit lokaler Seite (`https://appassets.androidplatform.net/assets/…`), wie bei RoomDeck. Alle Netz-Arbeit läuft nativ.
- **Reines Java (ohne Android-Abhängigkeit, auf der JVM testbar):**
  - `TvLink.java` – eigener WebSocket-Client (RFC 6455, Textframes, Ping/Pong, Maskierung, TLS mit beliebigem Zertifikat – der TV nutzt ein selbstsigniertes Zertifikat; nur an private IP-Adressen).
  - `TvProtocol.java` – Tastennamen, App-IDs, Nachrichtenformate.
  - `SamsungRest.java` – `/api/v2/`, App-Start, Magic-Paket.
  - `Ntfy.java` – Veröffentlichen und Abfragen.
  - `NtfyStream.java` – offene Live-Verbindung (JSON-Stream) für sofortige Befehle.
  - `Json.java` – kleine JSON-Hilfen.
- **Android-Teil:** `BridgeState` (Zustand + Einstellungen), `BridgeService` (Vordergrunddienst `specialUse`: ein Kanal-Faden mit Live-Stream und Abfrage-Rückfall, ein Arbeitsfaden für Befehle und TV-Verbindung), `BootReceiver` (startet den Dienst nach Neustart/Update), `MainActivity` (WebView, JS-Schnittstelle `Android`, SSDP-Suche mit MulticastLock).
- **Trennung:** Der Kanal-Faden stellt nur Aufgaben in eine Warteschlange. Der Arbeitsfaden verbindet den TV, sendet und antwortet. `synchronized` schützt Verbindung und Schreibvorgänge auf den Socket.
- **Sicherheit:** Der Chat-Code ist ein zufälliges Geheimnis (10 Zeichen, ~50 Bit); jeder im selben WLAN kann die TV-Verbindung sehen, aber ohne Code keine Befehle posten. Der Dienst ist nicht exportiert; die App hat keine `exported`-Komponente außer der Start-Activity. Klartext-HTTP wird nur zu privaten TV-Adressen im Heimnetz benutzt (`usesCleartextTraffic=true`, weil Samsung `/api/v2/` nur über HTTP auf 8001 antwortet). ntfy.sh sieht die Befehle im Klartext – keine Passwörter oder persönliche Daten darüber senden.
- **Grenzen:** Kein Screenshot, kein Auslesen was läuft (außer `PowerState`), keine App-Liste. Text tippen klappt nur bei Samsungs eigener Bildschirmtastatur, nicht bei Netflix/Prime. „An“ geht nur mit Wake-on-LAN und der TV-Einstellung „Power On with Mobile“. Installieren von Apps braucht weiterhin Entwicklermodus + Apps2Samsung.

## Was getestet wurde

| Prüfung | Ergebnis |
|---|---|
| Kamera-Blick, Maus, Selbsttest (nur Code, kein Gerätetest) | `CameraView` (altes `android.hardware.Camera`, JPEG ~640 px), `mouse`/`click` als `ProcessMouseDevice`-Frames, `photo` und Kamera-Blick senden Fotos als ntfy-Anhang; `Selbsttest` in der App prüft Senden und Abrufen über ntfy.sh |
| Maus am Handy (1.0.3, nur Code, kein Gerätetest) | `TvMouse` (eigener Sendethread, Warteschlange mit neuesten Bewegungen, `ProcessMouseDevice`: `Move`, `LeftClick`, Rad `Left`/`Right`), `MouseActivity` (Touchpad: Bewegung, Tipp = Klick, Zwei-Finger = Scroll; echte Maus per `Hover`; Android-TV-Fernbedienung per Tasten), Seite `www/mouse.html`; `Ntfy.join` (ntfy `/v1/ios/verify`) |
| `bridge/tools/protocol_test.py` (JVM + lokale Mock-Server): Handshake, Token, Ping→Pong, Tasten-/Text-/App-Nachrichten, 4 Fehlerfälle (abgelehnt, Zeitüberschreitung ohne Ereignis, stiller Port, keine Verbindung), Live-Stream mit sofortiger Zustellung, Maus-Nachrichten, tv-Gerät der Maus gegen einen Mock-TV (erste und zweite Sitzung), Join | bestanden: `ALL OK`, Mocks sahen 4 Chat-Textframes, 13 Maus-Bewegungen, 2 Klicks, 1 Rad, 1 Pong, 2 REST-Startaufrufe, 5 ntfy-Nachrichten (2 über den Live-Stream), 1 Join und das Wake-on-LAN-Paket |
| Echter ntfy.sh (`POST`, dann `GET …/json?poll=1&since=all`) | HTTP 200, Nachricht mit Text und ID zurückgelesen |
| Oberfläche in Chromium (Playwright, Demo-Zustand ohne Native-Schicht): 360 × 800, Aktionen Suche, IP prüfen, Verbinden, Kopieren, neuer Code (Rückfrage), Trennen, Tasten | keine Konsolenfehler, kein waagerechtes Überlaufen bei 320/360/412 px, alle Schaltflächen ≥ 44 px hoch (kleinste 44, Tastenfeld 54, Kopieren 48) |
| APK-Build (`aapt2`, `javac`, `d8`, `zipalign`, `apksigner`) | Signatur v2/v3 mit dem RoomDeck-Schlüssel (CN=RoomDeck, SHA-256 `1ac986fe…f019b66`), Paket `de.roomdeck.bridge`, minSdk 26, targetSdk 35, 1.0.3 / versionCode 4 |

**Nicht geprüft (kein Handy, kein Emulator, kein Samsung-TV):** Maus-Bedienung am echten Handy und TV (Touchpad, Zeiger am TV, Klick, Scrollen, echte Maus, TV-Fernbedienung am Handy, ntfy-Join), echter Start der App und des Vordergrunddienstes, SSDP-Suche im echten WLAN, TLS-Verbindung und Kopplung am TV („Zulassen“), tatsächliche Tastenwirkung, App-Start auf dem TV, Text-Eingabe, Wake-on-LAN, Verhalten bei Android-13+-Benachrichtigungen, Chats mit echtem Assistenten-Turn. Der WebSocket-Client ist gegen einen Mock getestet, nicht gegen ein echtes Tizen-Gerät.

## Dateien

- `bridge/src/main/java/de/roomdeck/bridge/*.java` – Quellcode
- `bridge/src/main/assets/www/` – Oberfläche (HTML, CSS, JS)
- `bridge/src/main/AndroidManifest.xml`, `bridge/src/main/res/` – Manifest, Ressourcen, Icon
- `scripts/build-bridge-apk.sh` – Build ohne Gradle: `VERSION_NAME=1.0.3 VERSION_CODE=4 bash scripts/build-bridge-apk.sh`
- `bridge/tools/MockTest.java`, `bridge/tools/protocol_test.py` – Offline-Protokolltest gegen Mocks (nicht im APK)
