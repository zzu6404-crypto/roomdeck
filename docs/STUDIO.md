# RoomDeck Studio 3.0.0 & RoomDeck TV 2.0.0

Stand: 24.12.2026. Release 2.0.0.

RoomDeck Studio ist die neue Glas-Version der bisherigen Bridge-App (gleiches Paket `de.roomdeck.bridge`, gleicher Signaturschlüssel, Chat-Code und TV-Verknüpfung bleiben erhalten). RoomDeck TV ist die eigene App für den Samsung-TV (Tizen). Beide gehören zusammen, funktionieren aber auch einzeln.

## Was die Apps können

### RoomDeck Studio (Android-Handy)

| Bereich | Funktion |
|---|---|
| **Start** | Fernseher suchen (SSDP) oder IP eingeben, verbinden/trennen; Schnellstart **YouTube**, **PS5**, **RoomDeck TV**; Fernbedienung (Power, Lauter/Leiser, Stumm, Steuerkreuz mit OK, Home, Zurück, Quelle, Menü, Play, Pause); **Touchpad & Maus** (öffnet die bekannte Maus-Seite; braucht kein Internet) |
| **TV-App: Vorschau** | 16:9-Bild wie auf dem TV (1920 × 1080, auf Kartenbreite skaliert): Hintergrund, Abdunkeln, Uhrzeit/Datum live, Kacheln, TV-Code. **Uhr und Datum mit dem Finger verschieben** (Pointer-Events, Maus-/Touch-Rückfall für alte WebViews), zwei Regler für die Größe (Uhr 40–260 %, Datum 50–250 %), „Uhr & Datum zurücksetzen“. Gesendet wird erst mit „An TV senden“ |
| **TV-App: Stil** | Hintergrund: 8 Farbverläufe (Aurora, Mitternacht, Abendrot, Ozean, Wald, Glut, Blüte, Frost) oder eigenes Foto; **Abdunkeln**: Aus, Leicht, Stark; **Textfarbe** für Uhr und Datum: Weiß, Warm, Eis, Mint, Rosé, Gold |
| **TV-App: Uhr & Datum** | Uhr an/aus, 24 oder 12 Stunden (AM/PM), Sekunden an/aus; Datum: Aus, Kurz („Do., 24. Dez.“), Lang („Donnerstag, 24. Dezember“), Zahlen („24.12.2026“); Vorschau-Zeile „Auf dem TV z. B.: …“ |
| **TV-App: Kacheln** | Kacheln: YouTube, PS5 (HDMI 1–4), eigene App (App-ID); Icon je Kachel: eingebaute Icons (YouTube, PS5, Netflix, Prime, Disney+, Apple TV, Browser), Buchstabe oder eigenes Bild; Reihenfolge mit ↑ ↓; **Kachel-Größe** Klein/Mittel/Groß; **Ausrichtung** Links/Mitte; **TV-Code** Anzeigen/Ausblenden; **An TV senden** |
| **TV-App: TV-Einstellungen** | Acht Knöpfe senden echte Samsung-Tasten direkt an den TV: **Bildmodus** (`KEY_PMODE`), **Bildformat** (`KEY_PICTURE_SIZE`), **Tools** (`KEY_TOOLS`), **Einstellungen** (`KEY_MENU`), **Art Mode** (`KEY_AMBIENT`), **Untertitel** (`KEY_CAPTION`), **Info** (`KEY_INFO`), **Quelle** (`KEY_SOURCE`). Der TV muss auf dem Start-Tab verbunden sein |
| **TV-App: Apps vom Fernseher** | „Apps vom TV laden“ fragt über den Fernbedienungskanal `ed.installedApp.get` ab; die Antwort wird geparst und als antippbare Chips angezeigt. Ein Tipp fügt die App als Kachel hinzu (doppelte werden übersprungen, höchstens 9 Kacheln). Antwortet der TV nicht (7 s Zeitlimit), erscheint ein ehrlicher Hinweis; viele neuere Tizen-Geräte ignorieren die Anfrage |
| **Chat** | Chat-Code mit dem Assistenten, Kopieren, neuer Code, „Akku nicht einschränken“, Selbsttest, Kamera-Blick, Log, Befehlsliste |
| **Neu native** | WLAN-Server (`/design`, `/img/…`, `/ping`), Galerie-Bildauswahl, Bildverkleinerung im WebView-Canvas (Hintergrund 1920 × 1080 JPEG, Icons 256 × 256 JPEG), Design-Speicher, App-Liste (`tvApps`-Brücke, Task `local:tvapps`) |

**PS5-Kachel:** Studio startet `RoomDeckTV.Home` per REST (`POST http://IP:8001/api/v2/applications/RoomDeckTV.Home`) und schickt `RDCMD hdmi <n>` auf das TV-Thema. Ist kein TV-Code gespeichert oder ist RoomDeck TV nicht installiert, geht die normale Quellenliste auf (`KEY_SOURCE`).

### RoomDeck TV (Samsung-TV, Tizen)

- Vollbild-Startbildschirm (1920 × 1080, skaliert auf die Anzeige): Hintergrund (8 Farbverläufe oder eigenes Foto, optional leicht oder stark abgedunkelt), **freie Uhr** (`#clock`) und **freies Datum** (`#date`) als eigene Widgets mit Position, Skalierung (`transform: scale`, Ursprung oben links), Farbe, Sekunden und Datumsformat, Kacheln mit Glas-Optik in drei Größen (linksbündig oder mittig), Fokusrahmen.
- Uhrzeit und Datum kommen von der Systemzeit des TVs. Ist die Uhr aus, erscheint oben links das kleine RoomDeck-Zeichen; der TV-Code oben rechts lässt sich ausblenden.
- Steuerung: Pfeile, OK (Enter), Zurück (10009); Mausbewegung setzt den Fokus.
- App-Kacheln starten über `tizen.application.launch(id)`; bekannte Icons sind eingebaut, eigene Icons werden als Bild angezeigt.
- HDMI-Kacheln: `tizen.systeminfo.getPropertyValue("VIDEOSOURCE")` → `tizen.tvwindow.setSource(src)` → `tizen.tvwindow.show(…, ["0","0","100%","100%"], "MAIN", "FRONT")`; Zurück schließt das HDMI-Bild (`tizen.tvwindow.hide`). Fehlt der Eingang, erscheint ein Hinweis.
- Oben rechts steht der **TV-Code** (6 Zeichen, stabil in `localStorage`). Beim ersten Start erklärt eine Glass-Karte die Verbindung; OK schließt sie.
- Sync: Die App fragt `https://ntfy.sh/rdtv-<code>/json?poll=1&since=…` ab (alle 2 s, CORS ist bei ntfy offen). Nachrichten:
  - `RDESIGN http://<handy-ip>:8787/design?v=…` → Design laden, Bilder (`/img/…`) als Data-URL holen, in `localStorage` speichern und anzeigen.
  - `RDCMD hdmi <1–4>` → HDMI-Eingang öffnen (nur wenn die Nachricht jünger als 120 s ist, damit ein später App-Start keinen alten Befehl ausführt).
- Ist das Handy nicht erreichbar, bleibt das zuletzt gespeicherte Design samt Bildern erhalten.

## Installieren

1. **RoomDeck Studio 3.0.0** auf dem Handy installieren (`RoomDeck-Studio-3.0.0.apk`). Über RoomDeck Studio 2.x oder die bisherige RoomDeck Bridge installieren; Paket und Schlüssel sind gleich, die alten Einstellungen bleiben.
2. **RoomDeck TV 2.0.0** herunterladen (`RoomDeck-TV-2.0.0.wgt`).
3. Am TV in **Apps2Samsung** „Install a file…“ wählen und die `.wgt` auswählen (oder die Quell-URL in Apps2Samsung eintragen). Apps2Samsung signiert und installiert die App.
4. RoomDeck TV auf dem TV öffnen → Code oben rechts. In Studio unten auf **TV-App** tippen, Code eingeben, **Speichern**.
5. In Studio oben in der **Vorschau** Uhr/Datum zurechtschieben und die Größe mit den Reglern wählen, darunter Stil, Kacheln und TV-Code einstellen → **An TV senden**. Der TV aktualisiert sich in wenigen Sekunden (gleiches WLAN, Studio offen).
6. Optional: In Apps2Samsung/am TV „Autorun Last App“ setzen, damit RoomDeck TV nach dem Einschalten erscheint.

## Technik

- **Studio-Paket:** `de.roomdeck.bridge`, Version 3.0.0 (versionCode 7), Label „RoomDeck Studio“, minSdk 26, targetSdk 35, Signatur wie RoomDeck.
- **TV-App:** `RoomDeckTV` / `RoomDeckTV.Home`, `tv/config.xml` Version 2.0.0, Rechte `internet`, `application.launch`, `application.info`, `tv.inputdevice`, `tv.window`, Profil `tv-samsung`, `hwkey-event="enable"`. `tv/index.html`, `tv/css/tv.css`, `tv/js/tv.js` sind bewusst ES5 und ohne `backdrop-filter`, `gap`, Grid oder `inset`, weil alte Tizen-WebViews (2016+) das nicht können. Glas entsteht aus halbtransparenten Verläufen, Rahmen und Schatten.
- **Design-Format (JSON v1, alle neuen Felder optional):**
  `{v:1, bg:"preset:aurora|midnight|sunset|ocean|forest|ember|blossom|frost"|"img/…jpg", dim:"off|soft|strong", clock:"on|off", clockX, clockY, clockScale, time:"24|12", seconds:"off|on", ink:"white|warm|ice|mint|rose|gold", date:"off|short|long|num", dateX, dateY, dateScale, tileSize:"s|m|l", tileAlign:"left|center", hideCode:true|false, tiles:[{id,label,kind:"app|hdmi",app|hdmi,icon}]}`.
  Standard: `bg:"preset:aurora"`, `dim:"off"`, `clock:"on"`, `clockX:96`, `clockY:62`, `clockScale:1`, `time:"24"`, `seconds:"off"`, `ink:"white"`, `date:"short"`, `dateX:clockX`, `dateY:clockY + round(178 × clockScale)`, `dateScale:1`, `tileSize:"m"`, `tileAlign:"left"`, `hideCode:false`. Alte Designs mit `clock:"big|small|off"` werden umgerechnet (`small` → an, Größe 0,44; `big` → an, Größe 1; `off` → aus). Grenzen: X −300…2200, Y −200…1300, Uhr-Größe 0,35…3, Datum-Größe 0,4…2,5; unbekannte Werte fallen auf den Standard zurück. Studio und TV normalisieren mit denselben Regeln.
- **Java-Klassen:**
  - `StudioStore.java` – TV-Code, Design-JSON (SharedPreferences `studio`), Bildordner `files/studio`, Bildnamenprüfung, WLAN-IP, TV-App-Liste (`tvAppsJson`, `tvAppsMsg`, `tvAppsBusy`).
  - `LanServer.java` – kleiner HTTP-Server (Standardport 8787, nächster freier Port bis 8796), `GET /design`, `GET /img/<name>`, `GET /ping`, CORS `*`, nur GET, Dateinamen ohne Pfadanteile. Reines Java, auf der JVM testbar.
  - `TvApps.java` (neu) – parst die `ed.installedApp.get`-Antwort (Objekt- oder doppelt kodiertes String-Format), prüft App-IDs, dedupliziert, höchstens 80 Einträge, gibt `[{"id","name"}]` zurück; `count(json)` zählt die Einträge. Reines Java, mit `bridge/tools/TvAppsTest.java` getestet.
- **Geänderte Klassen:** `MainActivity` (JS-Brücke: `getStudio`, `setTvCode`, `setDesign`, `saveImage`, `getImage`, `sendDesign`, `openPs5`, `openApp`, **`tvApps`**; `getStudio` liefert zusätzlich `tvApps`, `tvAppsBusy`, `tvAppsMsg`; Bildauswahl über `onShowFileChooser`), `BridgeService` (LAN-Server, lokale Aufgaben inkl. **`local:tvapps`**: Verbindung prüfen, `{"method":"ms.channel.emit","params":{"event":"ed.installedApp.get","to":"host"}}` senden, 7-Sekunden-Wächter; eingehende WS-Nachrichten werden auf die App-Liste geprüft), `TvProtocol` (neue Tastennamen `pmode`/`picture_mode`/`bildmodus`, `psize`/`picture_size`/`bildformat`, `ambient`/`art_mode`/`artmode`/`art`, `caption`/`subtitle`/`untertitel`; `appsListMessage()`).
- **Bilder:** Studio verkleinert Fotos vor dem Speichern (Hintergrund max. 1920 × 1080, JPEG; Icon 256 × 256, JPEG) und speichert sie im App-Ordner. Der LAN-Server liefert sie unter `/img/…`; die TV-App cached sie als Data-URL in `localStorage`. Nicht mehr verwendete Dateien löscht `StudioStore.saveDesign` beim nächsten Speichern.
- **ntfy:** TV-Thema `rdtv-<code>`; Chat-Thema bleibt `rdb-<chat-code>`. Studio sendet nur kleine Steuer-Nachrichten (`RDESIGN <url>`, `RDCMD hdmi <n>`), keine Bilder über ntfy.

## Grenzen und offene Punkte

- **Kein Gerätetest:** Weder Studio 3.0.0 noch RoomDeck TV 2.0.0 liefen auf einem echten Android-Handy oder Samsung-TV. Geprüft wurden Build, Signatur, JVM-Tests, Browser mit Demo-Native-Schicht und Chromium mit nachgebildeten Tizen-Schnittstellen (siehe [PRUEFUNG.md](PRUEFUNG.md)).
- **Tizen-WebKit:** Die TV-App ist für alte WebViews geschrieben, wurde aber nur in Chromium getestet. Schrift, Fokus, Skalierung und Timing können auf dem TV anders aussehen.
- **Apps2Samsung:** Ob die `.wgt` ohne Nachsignieren angenommen wird, muss am TV geprüft werden (Apps2Samsung signiert selbst). Der Autostart heißt dort „Autorun Last App“.
- **Samsung-Startbildschirm** (Hintergrund/Uhr des TVs selbst) und die Home-Taste bleiben unverändert; RoomDeck TV ist eine eigene App.
- **TV-Menüs statt Bildwerte:** Die Knöpfe unter „TV-Einstellungen“ öffnen die echten Samsung-Menüs (Bildmodus, Bildformat, Tools, Einstellungen, Art Mode, Untertitel, Info, Quelle). Helligkeit, Schärfe, Farbe und ähnliche Werte lassen sich darüber **nicht als Zahl** setzen – das erlaubt der Fernbedienungskanal nicht. Dafür bräuchte es Samsungs IP-Remote-Protokoll (Port 1515/1516, Token, am TV „IP Remote“ erlauben) oder den MobileBFF-Kanal neuerer Geräte; beides ist nicht eingebaut. Welche Menüs aufgehen, hängt vom TV-Modell und Jahrgang ab.
- **App-Liste:** `ed.installedApp.get` funktioniert vor allem bei älteren Tizen-Geräten (bis etwa Tizen 4). Viele neuere Samsung-TVs antworten nicht oder erst nach längerer Zeit; dann bleibt nur die App-ID von Hand. Icons aus der TV-Antwort werden nicht übertragen (die TV-internen Bildpfade sind vom Handy nicht lesbar) – bekannte Apps bekommen ihr eingebautes Icon, alle anderen Buchstabe oder eigenes Bild.
- **App-IDs:** Nur für YouTube (und weitere bekannte Apps) ist die Tizen-ID eingebaut. Für andere Apps muss die Tizen-App-ID von Hand eingetragen oder über „Apps vom TV laden“ geholt werden.
- **App-Installation auf dem TV:** RoomDeck Studio kann keine Android-TV-APKs auf dem Samsung-TV installieren – Tizen führt nur Tizen-Apps aus. Tizen-Apps werden mit Apps2Samsung aus dem Samsung-Store oder als `.wgt` installiert.
- **Bilder und WLAN:** Der LAN-Server läuft im Vordergrunddienst; ist Studio beendet oder das Handy in einem anderen WLAN, kann die TV-App ein neues Design nicht laden. Das zuletzt gespeicherte Design bleibt sichtbar.
- **HDMI direkt:** `tizen.tvwindow` setzt voraus, dass der TV den Eingang als verbunden meldet (`VIDEOSOURCE`). Sonst erscheint ein Hinweis.
