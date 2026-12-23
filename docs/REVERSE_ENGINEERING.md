# Reverse Engineering & Nachbau

Diese Seite dokumentiert, wie die öffentliche Seite
`https://couchtv.joshuaseage.com/get/?design=game-room#samsung`, die Samsung-Einrichtung und das Design „Gamers Room“ (Game Room) untersucht und für die Handy-App RoomDeck nachgebaut wurden. Stand: 23. Dezember 2026.

Die Rohdaten der Analyse (gespeicherte HTML-Seiten, Listing-JSON, Design-Vorschau, entpacktes WGT, geklontes Couch-TV-Repository, Apps2Samsung-Quellauszüge) liegen nur lokal im Arbeitsordner und sind **nicht** Teil dieses Repositories. Im Repository stehen die Ergebnisse und die App.

## 1. Untersuchte Quellen

| Quelle | Was daraus wurde |
|---|---|
| `https://couchtv.joshuaseage.com/get/?design=game-room#samsung` | Öffentliche Seite mit vorausgewähltem Design „Game Room“ und dem Samsung-Ablauf. |
| `https://couchtv.joshuaseage.com/api/listings?slug=game-room` | Öffentliche Listing-API: Metadaten und das vollständige Designdokument (bare JSON). |
| Vorschau `gamer-1920.webp` | Pixel-Referenz für Farben, Anordnung, Schriftgrößen und Karteninhalte. |
| `https://github.com/Seagey/couch-tv` (MIT, Commit `6f16a9e4…`, Release `v0.13.43`) | Offene Doku und Implementierung: `docs/SAMSUNG.md`, `docs/START-HERE.md`, Samsung-Setup und WGT-Build. |
| Release-Assets von Couch TV (`couch-tv-samsung.wgt`, `couch-tv-samsung-setup.zip`) | Dateinamen, Größen und Ablauf des PC-Setups; entpacktes WGT zur statischen Prüfung. |
| `https://github.com/Apps2Samsung/Apps2Samsung` (GPL-3.0) | Helfer-App: Release `v3.3.1`, Paket-ID, Deep-Link-Schema und Quellauszüge. |
| Öffentlicher Couch-TV-Studio-Konverter (`POST /api/publish`, `op:"convert"`) | Formatprüfung der von RoomDeck erzeugten Design-Datei. |

## 2. Das Design „Gamers Room“ (Game Room)

### 2.1 Metadaten aus der Listing-API

- **Titel:** Gamers Room · **Blurb:** „Play first, the controllers and the streams.“
- **Urheber:** Joshua Seage · **Preis:** kostenlos (0 AUD) · **Status:** approved
- **Kennzahlen:** 46 Installationen, 1 Like, 0 Saves (Stand des Abrufs)
- **Stile:** Dark, Bold · **Räume:** Living room, Office
- **Steuerungselemente:** Games, Clock, Batteries, Keep watching, App folder
- **Fähigkeiten:** „Play first: your games one press away“, „Controller batteries at a glance“, „Streams to keep watching“
- **Vorschau:** Still `gamer` (`gamer-1920.webp`), Kategorie Gaming, Tags `xbox`, `playstation`, `controllers`
- **Erstellt:** 2026-11-17

### 2.2 Designdokument (bare JSON v1)

Das Listing enthält das Design direkt als JSON. Es besteht aus `v`, `look`, `objects`, `elements` und `background`:

| Objekt | Art | Position (x, y) | Größe (w × h) | Besonderheit |
|---|---|---|---|---|
| `games` | `games` | 80, 60 | 1160 × 560 | `size: "xl"`, `start: true` |
| `clock` | `clock` | 1280, 60 | 560 × 160 | `opts: {date:false, align:"right"}`, `style: {ink:"accent", accent:"#9cff8f"}` |
| `pads` | `battery` | 1280, 260 | 560 × 360 | `style: {show:"live"}` |
| `keep` | `keeprow` | 80, 660 | 1160 × 360 | `opts: {label:""}` |
| `apps` | `folder` | 1280, 660 | 560 × 360 | `opts: {apps:[twitch, youtube, crunchyroll, netflix, spotify, stremio], cols:3}` |

- `look`: `rim: "rgba(120, 255, 140, 0.18)"`, `icons: "solid"`, `panel: "rgba(255, 255, 255, 0.07)"`
- `elements`: `clock`, `date`, `weather`, `people`, `quick`, `keep_watching`, `dock` sind jeweils `{hidden:true}`. Das Widget `clock` im Raster ist also aktiv, die alte Standard-Uhr der Startseite ausgeblendet.
- `background`: `colour: "#1f3d1a"`, `radial: true`, `colour2: "#0b0d10"`

Die Bühne ist 1920 × 1080. Alle Objekte liegen auf einem 6-Spalten-/4-Zeilen-Raster (Zellmaße 300 × 200 mit 80 px Rand und 40 px Abstand): `6x2`, `6x4`, `wide`, `xl`.

### 2.3 Messungen aus der Vorschau `gamer-1920.webp`

Die Vorschau wurde auf 960 px Breite herunterskaliert und vermessen; die Werte dienen der Nachbildung, nicht als Original-Assets:

- **Hintergrund:** radialer Verlauf von Dunkelgrün (`#1f3d1a`) in der Mitte zu fast Schwarz (`#0b0d10`) an den Rändern.
- **Spiele-Kacheln:** Grün `#0e670e`/`#0c550c` (Xbox Cloud), Oliv `#5d9300`/`#466f01` (GeForce NOW), Blaugrau `#1f3647`/`#172432` (Steam Link), Rot `#b4010e`/`#86010a` (Retro). Jede Kachel: Symbol oben links, Name und Unterzeile unten.
- **Playout „Play“:** eigene umrandete Fläche mit Gamepad-Symbol; die Kacheln sitzen in einem 4er-Raster.
- **Uhr:** rechts oben, große Ziffern in Limette `#9cff8f` mit weichem Schein, kleine `pm`-Endung, rechtsbündig, kein Datum.
- **Batterien:** dunkles Panel `#16151a` mit Blitz-Symbol und Titel „Batteries“; drei Ringe für Pad 1 (72 %), Pad 2 (12 %, roter Bogen) und Headset (55 %), Prozentwert fett, Name grau.
- **Keep watching:** drei Karten mit Szenenbild, dunklem Verlauf unten, kleinem blauem App-Badge, Titel („The Bear“, „Slow Horses“, „Bay of Fires“) und dünnem Fortschrittsbalken.
- **App-Ordner:** dunkles Panel, 3 × 2 Kacheln: Twitch `#9146ff`, YouTube `#ff0100`, Crunchyroll `#f47521`, Netflix weiß/rot, Spotify `#1ed760`/`#38c66d`, Stremio `#6c5ce7`/`#725bf4`.
- **Typografie der Vorschau:** fette, runde Display-Schrift für Titel (in der App Nunito 900), klare Sans für Fließtext und Zahlen (Inter).

### 2.4 Nachbau in RoomDeck

- Die TV-Bühne ist exakt 1920 × 1080 px und wird per CSS-`transform: scale(stageWidth / 1920)` auf jede Handybreite skaliert (gleiche Proportionen wie die Vorschau).
- Alle fünf Widgets sitzen an den Koordinaten aus dem Designdokument. Farben, Radien, Abstände und Schriftgrößen wurden aus der Vorschau abgeleitet und im Browser gegen das Referenzbild geprüft.
- **Eigene Assets:** Die Szenenbilder (See im Abendlicht, Küstenklippen, Wolken bei Sonnenuntergang), das App-Icon, die Kachelsymbole und die Mini-Badges sind eigene, für dieses Projekt erzeugte Motive. Es wurden keine Originalbilder, Logos oder Schriften aus der Vorschau übernommen.
- **Dynamik in der Vorschau:** Die Uhr läuft live (12 h mit `am`/`pm` oder 24 h), die Akku-Ringe und ihr Rotwerden unter 20 % folgen den Reglern im Anpassen-Sheet, die Akzentfarbe färbt Uhr, Ringe und Rahmen.
- **Was im Export landet:** RoomDeck erzeugt das Designdokument mit denselben Objekten, Koordinaten, `opts`, `style`, `elements` und `background`. Die Akzentfarbe ändert `look.rim` (Alpha 0,18) und `clock.style.accent`; Uhrformat und Akku-Stände sind ausdrücklich nur Vorschau.
- **WGT-Prüfung:** Das entpackte `couch-tv-samsung.wgt` enthält in seinem JavaScript keinen String „Game Room“. Das Design ist also kein eingebautes TV-Preset, sondern wird als Design-Datei bzw. über Couch-TV-Studio auf den TV gebracht.

## 3. Die Samsung-Einrichtung (Original vs. Handy)

### 3.1 Original auf der Seite und im Couch-TV-Projekt

Die Seite `get/?design=game-room#samsung` beschreibt für Samsung („Works with a computer“):

- **Du brauchst:** Mac oder Windows-PC, ca. 30 Minuten Setup, kostenloses Samsung-Konto.
- **Ablauf (PC):**
  1. `couch-tv-samsung-setup.zip` herunterladen und entpacken.
  2. `Install on Mac.command` bzw. `Install on Windows.cmd` starten; es zeigt „This computer's address is“ (z. B. 192.168.1.20).
  3. Am TV: **Apps** öffnen, **1 2 3 4 5** drücken (ohne Zifferntasten: **123** oder Farbpunkte; ab 2022 ggf. **App Settings** unten in Apps).
  4. **Developer mode** auf On, die Adresse des Computers eintippen (ohne führende Nullen) und **OK**.
  5. TV neu starten (Power-Taste ca. 5 Sekunden halten; The Frame: kurzer Druck nur Art Mode).
  6. Im Setup-Fenster **Return/Enter** drücken; es prüft den TV.
  7. In der Samsung-Anmeldeseite im Browser einloggen (Samsung-Zertifikat nur für diesen TV).
  8. Am TV ggf. **Allow** drücken; Couch TV wird installiert und öffnet sich.
  9. **Settings → General → Smart Features → Autorun Last App → On**, damit Couch TV beim Einschalten zurückkommt, wenn es zuletzt genutzt wurde.
  10. Design erstellen und an den TV senden (Couch TV → Designs → „Get a design from your phone“ bzw. Couch-TV-Studio).
- **Ohne PC laut Original:** Eingeschränkt. Ein Computer, der zu Hause läuft, öffnet Couch TV bei jedem Einschalten und liefert die echte Phone-Remote; ohne ihn bleibt „Autorun Last App“ und die Home-Taste bleibt bei Samsung.
- **Technischer Kern:** Das Setup entpackt die App (`CouchTV.wgt`, ca. 33,6 MB), nutzt die **Apps2Samsung CLI v3.3.1** (GPL-3.0) zum Signieren und Installieren über den Entwicklermodus und öffnet für die Anmeldung Samsungs eigene Seite (localhost-Callback). Das Setup-Zip ist ca. 33,6 MB groß.

### 3.2 Übernommener Apps2Samsung-Weg

- Release-Asset: `Apps2Samsung-v3.3.1-android.apk`, **41.275.984 Bytes**, SHA-256 `aa2edcdb5272266da618bf1e361a391022b8dbf5f1fed54ccc482ca6a12178e7`.
- Paket: `nl.madebypatrick.apps2samsung`.
- Deep Link aus den Quellauszügen (`InstallLinkHandler`/`MainActivity`): `apps2samsung://source?url=<URL-kodiert>`; die Quellenliste akzeptiert direkte `.wgt`-URLs. RoomDeck übergibt damit den offiziellen Link `https://github.com/Seagey/couch-tv/releases/latest/download/couch-tv-samsung.wgt`.
- Die Android-APK enthält den Quellcode der CLI nicht als Bibliothek; sie ist eine eigenständige App, die der Nutzer installiert. RoomDeck bettet sie nicht ein, sondern lädt sie von GitHub, prüft die Prüfsumme und öffnet sie.

### 3.3 Die zehn RoomDeck-Schritte

Die PC-Schritte wurden auf das reduziert, was ein Handy ohne Rechner leisten kann; die Reihenfolge folgt dem Original:

| # | RoomDeck-Schritt | Original-Bezug | Handy-Umsetzung | Grenze |
|---|---|---|---|---|
| 1 | Mit dem TV-WLAN verbinden | „Computer-Adresse“ (IP) | Handy-IP über `ConnectivityManager`/WLAN-Interfaces, kopierbar | — |
| 2 | Apps2Samsung installieren | Setup-Zip enthält Apps2Samsung | APK-Download von GitHub, SHA-256-Prüfung, Android-Installer | Zweite App nötig |
| 3 | Entwicklermodus am TV einschalten | Apps → 1 2 3 4 5 → Developer mode → Adresse | Kopierknopf für die Handy-IP, gleiche Tastencodes | Manuell am TV |
| 4 | TV neu starten | Power ca. 5 s halten | Anleitung | Manuell am TV |
| 5 | TV in Apps2Samsung verbinden | Setup prüft TV / „No TV was found“ | Apps2Samsung öffnen, Status prüfen | Fehlerbilder nur als Tipps |
| 6 | Couch-TV-App laden | Setup nutzt `couch-tv-samsung.wgt` | Deep Link öffnet Apps2Samsung mit der offiziellen WGT-Quelle; WGT-Link kopierbar | Abhängig von Apps2Samsung |
| 7 | Mit Samsung anmelden | Browser-Anmeldung, Zertifikat | Anleitung; Anmeldung läuft in Apps2Samsung auf Samsungs Seite | RoomDeck sieht kein Passwort |
| 8 | Auf dem TV erlauben | „Press Allow on the TV“ | Anleitung | Manuell am TV |
| 9 | Autorun Last App einschalten | Settings → General → Smart Features → Autorun Last App → On | Anleitung | Kein Autostart bei jedem Einschalten |
| 10 | Design aufs TV bringen | Design senden / Studio | Export als JSON, Teilen, Studio öffnen; Anleitung zum Senden per Code („Get a design“) oder Konto-Kopplung nach Couch-TV-Doku | Senden im Studio bleibt beim Nutzer |

## 4. Export und Formatprüfung

RoomDeck baut das Design-JSON deterministisch aus dem Zustand (Akzentfarbe) und prüft es nicht nur lokal, sondern wurde gegen den öffentlichen Studio-Konverter getestet:

```
POST https://couchtv.joshuaseage.com/api/publish
Content-Type: application/json
{"op":"convert","name":"game-room.json","file":"<bare Design-JSON als String>"}
```

Ergebnisse:

| Variante | HTTP | Antwort (Auszug) |
|---|---|---|
| Standard (Limette `#9cff8f`) | 200 | `ok: true`, „It passes every couch-tv check.“, `unmapped: []`, `dropped: []` |
| Cyan (`#7de8ff`) | 200 | `ok: true`, „It passes every couch-tv check.“, `unmapped: []`, `dropped: []` |
| Amber (`#ffc94d`) | 200 | `ok: true`, „It passes every couch-tv check.“, `unmapped: []`, `dropped: []` |
| Pink (`#ff8fc7`) | 200 | `ok: true`, „It passes every couch-tv check.“, `unmapped: []`, `dropped: []` |

Ein Wrapper-Objekt mit `design`-Feld wurde vom Konverter mit `400 unknown_format` abgewiesen; deshalb exportiert RoomDeck die **bare** Design-JSON. Die getesteten Dateien sind `export-default.json` und `export-cyan.json` (interne Analyseartefakte).

## 5. Was RoomDeck eigenständig löst

| Original Problem | RoomDeck |
|---|---|
| Seite ist eine Desktop-Anleitung, Schritte stehen in langen Textblöcken | 10-Schritte-Flow mit Fortschritt, Häkchen, Illustrationen, passenden Buttons; Fortschritt bleibt auf dem Handy |
| „Computer-Adresse“ muss man am PC ablesen | Handy-IP wird direkt angezeigt und kopiert |
| Setup-Zip mit CLI, die auf dem Handy nicht läuft | Offizielle Apps2Samsung-Android-App als Helfer, Download mit fester Version und SHA-256 |
| App-Installation am TV erfordert manuelles Hantieren mit Dateien | Deep Link mit offizieller WGT-Quelle |
| Design-Konvertierung im Studio | Fertige, geprüfte Design-Datei zum Speichern, Teilen oder Kopieren |
| Kein PC für die Vorschau | Offline-WebView mit 1:1-Nachbau, Vollbild, Anpassen, Vorschau-Fernbedienung |

## 6. Bewusste Design-Entscheidungen

- **Eigene Marke „RoomDeck“:** eigenes Icon, eigene Texte, eigene Farbwelt (Tiefgrün/Schwarz + Limette für die App-Hülle, warmes Papier `#FBFAF7` und Tinte `#14131A` als Orientierung an der Originalseite, Nunito 900 für Überschriften, Inter für Text). Keine Couch-TV-Logos oder Originaltexte in der App.
- **WebView statt nativer UI:** Eine Activity, ein lokaler Asset-Server, kleinstmögliche native Angriffsfläche; die Brücke kann nur IP lesen, Text kopieren, URLs öffnen, die fest verdrahtete Helfer-APK laden, Dateien speichern/teilen und vibrieren.
- **Helfer fest verdrahtet:** Version 3.3.1, URL und SHA-256 stehen als Konstanten in `MainActivity`; es gibt keine Eingabemöglichkeit für beliebige Download-URLs.
- **Dateifreigabe nur lesend:** `ExportProvider` liefert ausschließlich Dateien aus zwei app-privaten Ordnern mit geprüftem Dateinamen und temporärer URI-Berechtigung.
- **Kein Blob-Speichern in der WebView:** Speichern und Teilen laufen nativ (MediaStore bzw. `ACTION_SEND`), damit die Datei auch ohne Dateizugriff der WebView im Download-Ordner landet.
- **Android 15:** targetSdk 35 erzwingt Edge-to-Edge; die App setzt die Systemleisten-Abstände nativ als Ränder und färbt Statusleiste dunkel bzw. Navigationsleiste hell ein.

## 7. Prüfstand und offene Punkte

**Geprüft**

- Designdokument, Metadaten und Samsung-Schritte aus den öffentlichen Quellen extrahiert und mit dem Couch-TV-Quellcode abgeglichen.
- Oberfläche in Chromium (360 × 800, 375 × 812, 390 × 844, 2× Pixeldichte): alle vier Routen, Anpassen-Sheet, Export-Sheet, Vollbild, 10 Schritte inkl. Persistenz und Zurücksetzen, Fernbedienung per Klick und Tastatur, Info-Seite, Zurück-Taste (`roomdeckBack`), kein horizontales Überlaufen, keine Konsolenfehler.
- Native Brücke mit einer Nachbildung (`window.RoomDeckNative`) getestet: IP-Anzeige, Kopieren, Helfer-Fortschritt (20 % → 100 % → Installer), Fehlerfall, Rückkehr mit installiertem Helfer, Deep Link, Speichern, Teilen, Studio-Link.
- APK: Build mit `aapt2`/`javac`/`d8`/`zipalign`/`apksigner`, Signatur v2/v3 verifiziert, Badging (Paket `de.roomdeck.app`, minSdk 26, targetSdk 35, Version 1.0.9 / versionCode 10), DEX-Klassen und alle Assets im APK enthalten.
- WebView-Einstellungen um `setUseWideViewPort(true)` und `setLoadWithOverviewMode(false)` ergänzt (Viewport-Meta wird beachtet); UX-Prüfung der Screenshots mit Framework-Zitaten im internen Bericht `analysis/ux-audit/report.md`, alle fünf kleinen Funde in 1.0.9 behoben und nachgemessen. Manifest-Flags `enableOnBackInvokedCallback="true"`, `<queries>` für Apps2Samsung und die beiden App-Verknüpfungen sind im gebauten APK per `aapt2 dump xmltree` belegt. Vollständige Prüfliste und Geräte-Checkliste: [PRUEFUNG.md](PRUEFUNG.md).
- Tab-Wiederaufnahme im Browser geprüft: Nach Neustart ohne Sprungziel öffnet sich „Einrichten“ beim zuletzt gesehenen Schritt; nach „Info“ oder „Fernbedienung“ startet die App wieder auf „Design“. Screenshots in `docs/` mit Version 1.0.6 neu aufgenommen (360 × 800, 2×).
- Abschluss-Dialog im Browser geprüft: erscheint nach dem 10. erledigten Schritt (auch in beliebiger Reihenfolge), Fokusfalle aktiv, Escape schließt, „Hilfe öffnen“ und „Design ansehen“ führen zum richtigen Ziel.
- Oberfläche in Chromium bei 320, 360 und 412 px Breite auf allen vier Tabs geprüft: kein waagerechtes Überlaufen; `prefers-reduced-motion` ist in den Stylesheets enthalten.
- App-Verknüpfungen (`res/xml/shortcuts.xml`, Meta-Data `android.app.shortcuts`) im APK per `aapt2 dump xmltree` geprüft: zwei Shortcuts („Einrichten“, „Design“) mit lokaler Ziel-URL und explizitem Ziel `.MainActivity`.
- Design-Export gegen den Couch-TV-Konverter (Limette, Cyan, Amber, Pink): HTTP 200, `unmapped: []`, `dropped: []`.
- Schritt-Texte gegen `docs/SAMSUNG.md` (Couch TV) und die Studio-Hilfe „Send a design to your TV with a code“ abgeglichen; Hilfe-Sheet, „Bildschirm anlassen“ und Zurücksetzen-Rückfrage im Browser und mit Native-Mock getestet.

**Nicht geprüft (ehrliche Grenzen)**

- Kein Lauf auf einem echten Android-Handy oder Emulator: WebView-Darstellung, Systemleisten, Zwischenablage, WLAN-IP-Ermittlung, Vibrationsfeedback und der Android-Installer-Dialog sind nur statisch bzw. mit Mock getestet.
- Kein Lauf auf einem Samsung-TV: Entwicklermodus, Apps2Samsung-Verbindung, Samsung-Anmeldung, Installation und Öffnen von Couch TV wurden nicht selbst durchgeführt.
- Der echte Apps2Samsung-Download in der App (Netzwerk, Weiterleitungen, Fortschritt) ist nur statisch geprüft; die Datei-URL und SHA-256 stammen aus der Release-API.
- Der Import der Designdatei im Couch-TV-Studio und die Übertragung auf einen TV wurden nicht getestet; geprüft wurde nur der Konverter-Endpunkt.
- Die Fernbedienung ist eine Vorschau und sendet keine echten TV-Signale.

## 8. Quellen

- Couch TV: <https://github.com/Seagey/couch-tv> (MIT) · Doku `docs/SAMSUNG.md`, `docs/START-HERE.md` · Release `v0.13.43`
- Couch-TV-Studio: <https://couchtv.joshuaseage.com/design/> · Listing-API `https://couchtv.joshuaseage.com/api/listings?slug=game-room`
- Apps2Samsung: <https://github.com/Apps2Samsung/Apps2Samsung> (GPL-3.0) · Release `v3.3.1`
- Schriften: Nunito und Inter (SIL OFL 1.1)
