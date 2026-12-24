# Prüfung & Testliste

Stand: Version 1.3.0 (24.12.2026), RoomDeck Studio 2.1.0, RoomDeck TV 1.1.0. Diese Datei sagt ehrlich, was geprüft wurde – und was nicht.

## Was automatisch geprüft wurde

| Bereich | Prüfung | Ergebnis |
|---|---|---|
| Oberfläche | Chromium (Playwright) mit denselben HTML/CSS/JS-Dateien wie im APK, 320 / 360 / 412 / 1024 px | kein waagerechtes Überlaufen, keine Konsolenfehler |
| Bedienbarkeit | Heuristische UX-Prüfung der Screenshots (Nielsen, WCAG 2.1, Fitts, Hick, Fogg u. a.) plus Messung im Browser: Zielgrößen und Kontraste | 5 kleine Funde, alle in 1.0.9 behoben: Schritt-Punkte 28 × 34 → 61 × 44 px (zwei Reihen), Fußleisten-Links 36 → 44 px, inaktive Tabs 4,44:1 → 6,05:1, Kicker 4,13:1 → 6,46:1, Kopf-Chip 28 → 34/36 px |
| Design | 5 Zonen, 4 Tabs, Vollbild, „Anpassen“ (4 Akzente, Uhrformat, Akku-Regler), Speichern über Neuladen | bestanden |
| Einrichtung | 10 Schritte vor/zurück, „Erledigt & weiter“, Fortschritt, „Alle 10 Schritte“, Abschluss-Dialog, Fortschritt zurücksetzen (2-Tap) | bestanden |
| Hilfe & Extras | Hilfe-Sheet (6 Abschnitte), „Bildschirm anlassen“ (inkl. Native-Mock `setKeepScreenOn`), Tab-Wiederaufnahme beim Neustart | bestanden |
| Fernbedienung | Steuerkreuz, OK, Home, Zurück, Tastatur (Pfeile, Enter, 1–5, Escape), Widget-Details | bestanden |
| Export | 4 Akzente an den öffentlichen Couch-TV-Konverter (`POST /api/publish`, `op: \"convert\"`) | HTTP 200, `ok: true`, „It passes every couch-tv check.“, `unmapped: []`, `dropped: []` |
| Native-Brücke | Mock-Tests: IP, Kopieren, Links, Helfer-Phasen (`progress`, `ready`, `permission`, `installer`, `error`), MB-Anzeige, Deep-Link-Fallback, Speichern/Teilen, JSON kopieren | bestanden |
| APK | `aapt2`-Build, `apksigner verify` (v2/v3, gleicher Signer je Version), Badging (Paket, minSdk 26, targetSdk 35, Version/versionCode), Assets und DEX-Inhalt | bestanden |
| Veröffentlichung | Release-APK heruntergeladen, SHA-256 mit lokalem Build verglichen | identisch |

Jede Version 1.0.0–1.0.9 wurde vor der Veröffentlichung gebaut, in Chromium getestet (soweit die Änderung die Oberfläche betraf) und nach dem Upload erneut heruntergeladen und per SHA-256 verglichen. 1.1.0 ändert an RoomDeck nur die Versionsnummer; der Inhalt der Oberfläche ist der von 1.0.9.

### RoomDeck Bridge 1.0.3 (zweites APK im Release 1.1.0)

| Bereich | Prüfung | Ergebnis |
|---|---|---|
| Protokoll (JVM) | `bridge/tools/protocol_test.py`: reine Java-Klassen gegen lokale Mock-Server (WebSocket-TVs in 4 Modi, REST, ntfy-Attrappe mit Live-Stream, UDP-Empfänger) | `ALL OK`; Mocks sahen 4 Chat-Textframes, 13 Maus-Bewegungen, 2 Klicks, 1 Rad, 1 Pong, 2 REST-Startaufrufe, 5 ntfy-Nachrichten (2 über den Live-Stream), 1 Join, Magic-Paket (102 Bytes). Neu in 1.0.3: Maus-Nachrichten (`Move`, `LeftClick`, Rad), `TvMouse` gegen einen Mock-TV (erste und zweite Sitzung), `Ntfy.join` |
| Chat-Kanal | echter ntfy.sh: `POST /<thema>`, dann `GET /<thema>/json?poll=1&since=all` | HTTP 200, Nachricht mit ID und Text zurückgelesen |
| Oberfläche (Stand 1.0.2) | Chromium (Playwright) im Demo-Zustand (ohne Native-Schicht), 320/360/412/1024 px; Suche, IP-Prüfung, Verbinden, Kopieren, neuer Code mit Rückfrage, Trennen, Tastenfeld | keine Konsolenfehler, kein Überlauf, Schaltflächen ≥ 44 px (Tastenfeld 54, Kopieren 48, Trennen 44). **In 1.0.3 nicht neu angesehen:** „Maus öffnen“-Karte und die neue Seite `mouse.html` (nur JS-Syntax per `node --check`) |
| APK | `scripts/build-bridge-apk.sh`, Signatur, Badging | v2/v3 mit RoomDeck-Schlüssel, `de.roomdeck.bridge`, minSdk 26, targetSdk 35, 1.0.3 / versionCode 4 |
| Release | Bridge-APK und RoomDeck-APK heruntergeladen und per SHA-256 verglichen | identisch |

**Bridge nicht geprüft:** Maus am echten Handy/TV (Touchpad, Zeiger, Klick, Scroll, echte Maus, Android-TV-Fernbedienung), ntfy-Join gegen echtes ntfy.sh, Start auf echtem Android, Vordergrunddienst, SSDP-Suche im echten WLAN, TLS-Kopplung und „Zulassen“ am TV, Wirkung der Tasten am TV, App-Start, Text-Eingabe, Wake-on-LAN, Berechtigungsdialog für Benachrichtigungen, kompletter Ablauf mit einem echten Assistenten-Turn.

### RoomDeck Studio 2.1.0 & RoomDeck TV 1.1.0 (Release 1.3.0)

| Bereich | Prüfung | Ergebnis |
|---|---|---|
| Syntax | `node --check` für `tv/js/tv.js` und `bridge/src/main/assets/www/js/app.js` | bestanden |
| LAN-Server (JVM) | `bridge/tools/LanServerTest.java` gegen `LanServer.java`: Start, Portwahl, `/ping`, `/design` (live + Query), Bildbytes als JPEG/PNG, CORS, 404, Pfad-Ausbruch, POST → 405 | 13 Prüfungen, `ALL OK` |
| Protokoll (JVM) | `bridge/tools/protocol_test.py` (Mock-TV, REST, ntfy, Maus, Wake-on-LAN) plus neue Prüfung `RoomDeck TV` → `RoomDeckTV.Home` | `ALL OK` |
| Studio-Oberfläche | Chromium (Playwright), 390 × 844 bei 2-facher Pixeldichte, Demo-Native-Schicht: Tabs, Fernbedienungstasten, Maus öffnen, Suche/Verbinden, PS5-Rückfall auf Quellenliste, TV-Code speichern, Hintergrund/Abdunkeln/Uhrzeit-Format/Datum speichern inkl. Vorschau-Zeile, Kachel-Editor (HDMI-Port, eigene App, App-ID-Prüfung, Icon-Auswahl), Kachel verschieben, Senden-Status, PS5 mit TV-Code → HDMI 3, Chat-Code/Kopieren/neuer Code/Selbsttest, keine JS-Fehler | bestanden |
| TV-Oberfläche | Chromium (Playwright), 1920 × 1080, Tizen-Schnittstellen nachgebildet (`tizen.application`, `tizen.systeminfo`, `tizen.tvwindow`): Erststart-Karte, TV-Code, OK schließt, YouTube startet `111299001912`, Pfeilnavigation, PS5 → HDMI 1 im Vollbild (`0,0,100%,100%`, `MAIN`, `FRONT`), Zurück schließt HDMI, Zurück beendet App, Skalierung bei 1280 × 720; Uhr 12 h mit AM/PM und 24 h, Datum kurz/lang/aus, Abdunkeln leicht/aus | bestanden |
| Sync (echt) | TV-App gegen echtes ntfy.sh und lokalen Design-/Bildserver: `RDESIGN …` → Design + Hintergrund + Icon geladen, angezeigt, in `localStorage` gespeichert; nach Neuladen ohne Server weiter sichtbar; `RDCMD hdmi 3` öffnet HDMI 3 | bestanden |
| Gesamt | 64 Browser-Prüfungen (Studio + TV) | `ALL UI CHECKS OK (64)` |
| Builds | `scripts/build-bridge-apk.sh` → `RoomDeck-Studio-2.1.0.apk` (262 KB), `scripts/build-tv-wgt.sh` → `RoomDeck-TV-1.1.0.wgt` (105 KB), `scripts/build-apk.sh` → `RoomDeck-1.3.0.apk` (482 KB) | signiert (v2/v3, RoomDeck-Schlüssel), Badging: `de.roomdeck.bridge`, 2.1.0 / versionCode 6, Label „RoomDeck Studio“; WGT 1.1.0 mit `config.xml` an der Wurzel |
| Release | Studio-APK, TV-WGT und RoomDeck-APK aus Release 1.3.0 heruntergeladen, SHA-256 mit den lokalen Builds verglichen, Signatur geprüft | identisch; Studio `13adca0b…`, WGT `f7d5007c…`, RoomDeck `4da49352…`; Signer `1ac986fe…` (gleich wie Bridge 1.0.3) |

**Studio & RoomDeck TV nicht geprüft:** Start auf echtem Android-Gerät, Bildauswahl über die Galerie (`onShowFileChooser`) und Canvas-Verkleinerung in der WebView, JS-Brücke auf dem Handy, LAN-Server im echten WLAN (Port 8787, Firewall/Hotspot), WLAN-IP-Ermittlung, Design-Sync zwischen echtem Handy und TV, Installation der `.wgt` über Apps2Samsung (Signierung, Rechte), Start und Darstellung in der Tizen-WebView, `tizen.application.launch` für YouTube, `tizen.tvwindow` für HDMI, Fernbedienungsfokus mit echter TV-Fernbedienung, „Autorun Last App“, Verhalten bei Handy aus/anderem WLAN.

**Testliste für das echte Gerät (Studio + RoomDeck TV):**

1. Studio öffnen → oben rechts muss „TV verbunden“ oder der Hinweis zum Suchen erscheinen; RoomDeck Bridge war vorher installiert (gleicher Code, gleiche TV-IP).
2. Tasten der Fernbedienung testen (Lauter, OK, Home, Zurück); „Touchpad & Maus“ öffnet die Maus.
3. RoomDeck TV auf dem TV öffnen → Code oben rechts notieren, in Studio unter **TV-App** eintragen und speichern.
4. Hintergrund „Abendrot“, Uhr „Klein“ mit „12 Stunden“, Datum „Lang“ und Abdunkeln „Leicht“ wählen, Kachel PS5 auf den richtigen HDMI-Anschluss stellen, **An TV senden** → der TV soll „Design aktualisiert“ zeigen. Danach Datum „Aus“ senden → das Datum verschwindet.
5. Am TV mit der Fernbedienung: Kachel YouTube mit OK starten; PS5-Kachel öffnen (Bild der Konsole), mit Zurück schließen.
6. In Studio Start → **PS5** tippen (TV-App muss installiert sein) → RoomDeck TV soll aufgehen und HDMI öffnen.
7. Eigenes Foto als Hintergrund und eigenes Icon für eine Kachel wählen und senden; App kurz schließen und RoomDeck TV neu starten → Design muss erhalten bleiben.

## Was nicht geprüft wurde (RoomDeck)

Es gab **kein echtes Android-Handy, keinen Emulator und keinen Samsung-TV**. Deshalb sind diese Punkte nur gebaut, statisch geprüft oder mit Native-Mock getestet – nicht auf Gerät:

- Start der WebView-App, Ladezeit, Zurück-Geste (Android 13+), Tastatur-Insets
- Installer-Dialog, Berechtigung „Unbekannte Apps installieren“, automatischer Installer nach dem Erlauben
- Download und SHA-256-Prüfung der Apps2Samsung-APK auf dem Handy
- Deep Link `apps2samsung://source?url=…` und der Fallback über die kopierte WGT-URL
- Samsung-Anmeldung, Couch-TV-Quelle, TV-Verbindung, Autorun Last App, Design auf dem TV
- „Design speichern“ (MediaStore/Downloads), „Design teilen“ (Teilen-Menü), Zwischenablage, Vibration
- „Bildschirm anlassen“ (`FLAG_KEEP_SCREEN_ON`), Schnellverknüpfungen (App-Symbol lange drücken), WebView-Neustart nach Absturz, Fehlerseite „Neu laden“

## Testliste für das echte Handy – RoomDeck

Wenn du die APK installiert hast, sind das die schnellsten Proben (ca. 5 Minuten):

1. **Info-Tab öffnen** → bei „Version“ muss `1.1.0` stehen, Modus „Android-App“.
2. **Schritt 1** → IP wird angezeigt (nicht leer, keine `127.…`), „IP kopieren“ zeigt eine Meldung.
3. **Schritt 2** → „Laden & installieren“: Fortschritt in Prozent und MB, danach SHA-256-Prüfung und Android-Installer. Falls „Unbekannte Apps installieren“ fehlt: erlauben, zurück zu RoomDeck – der Installer öffnet sich von selbst.
4. **Schritt 5** → „Couch TV in Apps2Samsung öffnen“ → Apps2Samsung startet mit der Couch-TV-Quelle. Kommt nur „Link nicht angenommen“, ist die App offen und der WGT-Link kopiert.
5. **Einrichtung unten** → „Bildschirm anlassen“: Display bleibt an; nochmal tippen: wieder aus.
6. **Design-Tab** → „Design teilen“ → „Design speichern“: Datei `game-room.roomdeck.json` erscheint unter Downloads/RoomDeck; „Design teilen“ öffnet das Teilen-Menü.
7. **App-Symbol lange drücken** → „Einrichten“ und „Design“ öffnen die richtige Seite.
8. **Einrichten, App schließen, neu öffnen** → die App landet wieder bei deinem Schritt.

Wenn etwas nicht klappt: In der Einrichtung unten auf „Hilfe & Fehlersuche“ tippen oder die Beobachtung notieren (Schritt, Meldung auf dem Bildschirm).

## Testliste für RoomDeck Bridge

1. **App öffnen** → Benachrichtigung „RoomDeck Bridge ist bereit“ erscheint (bei Android 13+ Benachrichtigungen erlauben). Oben steht ein 10-stelliger Code.
2. **„Fernseher suchen“** → der eigene Samsung-TV erscheint in der Liste (TV an, gleiches WLAN). Sonst IP von Hand eintippen.
3. **TV antippen** → am TV erscheint die Frage nach der Fernbedienungsfreigabe; mit der TV-Fernbedienung **Zulassen** wählen. Danach zeigt die App „TV verbunden“ und den TV-Namen.
4. **Tasten testen** → Lauter/Leiser und OK reagieren am TV.
5. **Chat** → Code in den Chat schicken und z. B. „Mach lauter“ sagen. Wenn die Antwort „OK“ meldet, die Lautstärke am TV aber gleich bleibt, notieren was in der App unter „Zuletzt“ steht.
6. **Hintergrund** → Home drücken, 1 Minute warten, dann einen Chat-Befehl senden. Klappt es nicht, in den Android-Einstellungen die Akku-Optimierung für RoomDeck Bridge auf „Nicht einschränken“ stellen.
7. **Power an** → „Mach den Fernseher an“ testen; am TV muss Einstellungen → Allgemein → Netzwerk → Expert Settings → „Power On with Mobile“ an sein.
