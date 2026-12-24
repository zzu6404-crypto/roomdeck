# RoomDeck Studio 2.1.0 & RoomDeck TV 1.1.0

Stand: 24.12.2026. Release 1.3.0.

RoomDeck Studio ist die neue Glas-Version der bisherigen Bridge-App (gleiches Paket `de.roomdeck.bridge`, gleicher Signaturschlüssel, Chat-Code und TV-Verknüpfung bleiben erhalten). RoomDeck TV ist die eigene App für den Samsung-TV (Tizen). Beide gehören zusammen, funktionieren aber auch einzeln.

## Was die Apps können

### RoomDeck Studio (Android-Handy)

| Bereich | Funktion |
|---|---|
| **Start** | Fernseher suchen (SSDP) oder IP eingeben, verbinden/trennen; Schnellstart **YouTube**, **PS5**, **RoomDeck TV**; Fernbedienung (Power, Lauter/Leiser, Stumm, Steuerkreuz mit OK, Home, Zurück, Quelle, Menü, Play, Pause); **Touchpad & Maus** (öffnet die bekannte Maus-Seite; braucht kein Internet) |
| **TV-App** | TV-Code der TV-App speichern; Hintergrund: 5 Farbverläufe (Aurora, Mitternacht, Abendrot, Ozean, Wald) oder eigenes Foto; **Abdunkeln**: Aus, Leicht, Stark; **Uhr**: Groß, Klein, Aus sowie 24 oder 12 Stunden (AM/PM); **Datum**: Aus, Kurz („Do., 24. Dez.“), Lang („Donnerstag, 24. Dezember“) mit Vorschau-Zeile; Kacheln: YouTube, PS5 (HDMI 1–4), eigene App (App-ID); Icon je Kachel: eingebaute Icons (YouTube, PS5, Netflix, Prime, Disney+, Apple TV, Browser), Buchstabe oder eigenes Bild; Reihenfolge mit ↑ ↓; **An TV senden** |
| **Chat** | Chat-Code mit dem Assistenten, Kopieren, neuer Code, „Akku nicht einschränken“, Selbsttest, Kamera-Blick, Log, Befehlsliste |
| **Neu native** | WLAN-Server (`/design`, `/img/…`, `/ping`), Galerie-Bildauswahl, Bildverkleinerung im WebView-Canvas (Hintergrund 1920 × 1080 JPEG, Icons 256 × 256 JPEG), Design-Speicher |

**PS5-Kachel:** Studio startet `RoomDeckTV.Home` per REST (`POST http://IP:8001/api/v2/applications/RoomDeckTV.Home`) und schickt `RDCMD hdmi <n>` auf das TV-Thema. Ist kein TV-Code gespeichert oder ist RoomDeck TV nicht installiert, geht die normale Quellenliste auf (`KEY_SOURCE`).

### RoomDeck TV (Samsung-TV, Tizen)

- Vollbild-Startbildschirm (1920 × 1080, skaliert auf die Anzeige): Hintergrund (Farbverlauf oder eigenes Foto, optional leicht oder stark abgedunkelt), Uhr (Groß/Klein/Aus; 24 Stunden oder 12 Stunden mit AM/PM) und deutsches Datum (Aus, Kurz oder Lang), Kacheln mit Glas-Optik, Fokusrahmen. Uhrzeit und Datum kommen von der Systemzeit des TVs.
- Steuerung: Pfeile, OK (Enter), Zurück (10009); Mausbewegung setzt den Fokus.
- App-Kacheln starten über `tizen.application.launch(id)`; bekannte Icons sind eingebaut, eigene Icons werden als Bild angezeigt.
- HDMI-Kacheln: `tizen.systeminfo.getPropertyValue("VIDEOSOURCE")` → `tizen.tvwindow.setSource(src)` → `tizen.tvwindow.show(…, ["0","0","100%","100%"], "MAIN", "FRONT")`; Zurück schließt das HDMI-Bild (`tizen.tvwindow.hide`). Fehlt der Eingang, erscheint ein Hinweis.
- Oben rechts steht der **TV-Code** (6 Zeichen, stabil in `localStorage`). Beim ersten Start erklärt eine Glass-Karte die Verbindung; OK schließt sie.
- Sync: Die App fragt `https://ntfy.sh/rdtv-<code>/json?poll=1&since=…` ab (alle 2 s, CORS ist bei ntfy offen). Nachrichten:
  - `RDESIGN http://<handy-ip>:8787/design?v=…` → Design laden, Bilder (`/img/…`) als Data-URL holen, in `localStorage` speichern und anzeigen.
  - `RDCMD hdmi <1–4>` → HDMI-Eingang öffnen (nur wenn die Nachricht jünger als 120 s ist, damit ein später App-Start keinen alten Befehl ausführt).
- Ist das Handy nicht erreichbar, bleibt das zuletzt gespeicherte Design samt Bildern erhalten.

## Installieren

1. **RoomDeck Studio 2.1.0** auf dem Handy installieren (`RoomDeck-Studio-2.1.0.apk`). Über RoomDeck Studio 2.0.0 oder die bisherige RoomDeck Bridge installieren; Paket und Schlüssel sind gleich, die alten Einstellungen bleiben.
2. **RoomDeck TV 1.1.0** herunterladen (`RoomDeck-TV-1.1.0.wgt`).
3. Am TV in **Apps2Samsung** „Install a file…“ wählen und die `.wgt` auswählen (oder die Quell-URL in Apps2Samsung eintragen). Apps2Samsung signiert und installiert die App.
4. RoomDeck TV auf dem TV öffnen → Code oben rechts. In Studio unten auf **TV-App** tippen, Code eingeben, **Speichern**.
5. In Studio Hintergrund, Abdunkeln, Uhr, Datum und Kacheln wählen → **An TV senden**. Der TV aktualisiert sich in wenigen Sekunden (gleiches WLAN, Studio offen).
6. Optional: In Apps2Samsung/am TV „Autorun Last App“ setzen, damit RoomDeck TV nach dem Einschalten erscheint.

## Technik

- **Studio-Paket:** `de.roomdeck.bridge`, Version 2.1.0 (versionCode 6), Label „RoomDeck Studio“, minSdk 26, targetSdk 35, Signatur wie RoomDeck.
- **Design-Format (JSON v1):** `{v:1, bg:"preset:aurora|midnight|sunset|ocean|forest"|"img/…jpg", clock:"big|small|off", time:"24"|"12", date:"off|short|long", dim:"off|soft|strong", tiles:[{id,label,kind:"app|hdmi",app|hdmi,icon}]}`. Fehlende Felder ergänzt die TV-App mit `clock:"big"`, `time:"24"`, `date:"short"`, `dim:"off"` – alte Designs bleiben gültig.
- **Neue Java-Klassen:**
  - `StudioStore.java` – TV-Code, Design-JSON (SharedPreferences `studio`), Bildordner `files/studio`, Bildnamenprüfung, WLAN-IP.
  - `LanServer.java` – kleiner HTTP-Server (Standardport 8787, nächster freier Port bis 8796), `GET /design`, `GET /img/<name>`, `GET /ping`, CORS `*`, nur GET, Dateinamen ohne Pfadanteile. Reines Java, auf der JVM testbar.
- **Geänderte Klassen:** `MainActivity` (JS-Brücke: `getStudio`, `setTvCode`, `setDesign`, `saveImage`, `getImage`, `sendDesign`, `openPs5`, `openApp`; Bildauswahl über `onShowFileChooser`), `BridgeService` (startet den LAN-Server, lokale App-Start-Aufgaben), `TvProtocol` (App-ID `RoomDeckTV.Home`), Texte/Icons.
- **TV-App:** `tv/config.xml` – Paket `RoomDeckTV`, App-ID `RoomDeckTV.Home`, Rechte `internet`, `application.launch`, `application.info`, `tv.inputdevice`, `tv.window`, Profil `tv-samsung`, `hwkey-event="enable"`. `tv/index.html`, `tv/css/tv.css`, `tv/js/tv.js` sind bewusst ES5 und ohne `backdrop-filter`, `gap`, Grid oder `inset`, weil alte Tizen-WebViews (2016+) das nicht können. Glas entsteht aus halbtransparenten Verläufen, Rahmen und Schatten.
- **Bilder:** Studio verkleinert Fotos vor dem Speichern (Hintergrund max. 1920 × 1080, JPEG; Icon 256 × 256, JPEG) und speichert sie im App-Ordner. Der LAN-Server liefert sie unter `/img/…`; die TV-App cached sie als Data-URL in `localStorage`. Nicht mehr verwendete Dateien löscht `StudioStore.saveDesign` beim nächsten Speichern.
- **ntfy:** TV-Thema `rdtv-<code>`; Chat-Thema bleibt `rdb-<chat-code>`. Studio sendet nur kleine Steuer-Nachrichten (`RDESIGN <url>`, `RDCMD hdmi <n>`), keine Bilder über ntfy.

## Grenzen und offene Punkte

- **Kein Gerätetest:** Weder Studio noch RoomDeck TV liefen auf einem echten Android-Handy oder Samsung-TV. Geprüft wurden Build, Signatur, JVM-Tests und Chromium mit nachgebildeten Tizen-Schnittstellen (siehe [PRUEFUNG.md](PRUEFUNG.md)).
- **Tizen-WebKit:** Die TV-App ist für alte WebViews geschrieben, wurde aber nur in Chromium getestet. Schrift, Fokus und Timing können auf dem TV anders aussehen.
- **Apps2Samsung:** Ob die `.wgt` ohne Nachsignieren angenommen wird, muss am TV geprüft werden (Apps2Samsung signiert selbst). Der Autostart heißt dort „Autorun Last App“.
- **Samsung-Startbildschirm** (Hintergrund/Uhr des TVs selbst) und die Home-Taste bleiben unverändert; RoomDeck TV ist eine eigene App.
- **App-IDs:** Nur für YouTube (und weitere bekannte Apps) ist die Tizen-ID eingebaut. Für andere Apps muss die Tizen-App-ID von Hand eingetragen werden; eine App-Liste vom TV auszulesen ist nicht eingebaut, weil die ID je App und Land variieren kann.
- **App-Installation auf dem TV:** RoomDeck Studio kann keine Android-TV-APKs auf dem Samsung-TV installieren – Tizen führt nur Tizen-Apps aus. Tizen-Apps werden mit Apps2Samsung aus dem Samsung-Store oder als `.wgt` installiert.
- **Bilder und WLAN:** Der LAN-Server läuft im Vordergrunddienst; ist Studio beendet oder das Handy in einem anderen WLAN, kann die TV-App ein neues Design nicht laden. Das zuletzt gespeicherte Design bleibt sichtbar.
- **HDMI direkt:** `tizen.tvwindow` setzt voraus, dass der TV den Eingang als verbunden meldet (`VIDEOSOURCE`). Sonst erscheint ein Hinweis.
