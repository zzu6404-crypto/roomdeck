<p align="center"><img src="docs/banner.svg" width="100%" alt="RoomDeck – Gamers Room für Samsung-TV, ohne PC"></p>

<h1 align="center">RoomDeck</h1>

<p align="center"><b>Gamers Room für deinen Samsung-TV einrichten – ohne PC, direkt auf dem Handy.</b><br>
Kein Konto bei RoomDeck, keine Werbung, keine Telemetrie. Nur du, dein Handy und dein TV.</p>

<p align="center">
  <img src="https://img.shields.io/badge/Plattform-Android%208%2B-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Plattform: Android 8 oder neuer">
  <img src="https://img.shields.io/badge/Stack-WebView%20%2B%20Java-14131A?style=for-the-badge" alt="Stack: WebView und Java">
  <img src="https://img.shields.io/badge/Gr%C3%B6%C3%9Fe-%E2%89%88500%20KB-9CFF8F?style=for-the-badge&logoColor=0B1410" alt="Größe: etwa 500 KB">
  <img src="https://img.shields.io/badge/Preis-Kostenlos-FFC94D?style=for-the-badge&logoColor=0B1410" alt="Preis: kostenlos">
</p>

<p align="center">
  <a href="../../releases/latest"><img src="https://img.shields.io/badge/APK%20herunterladen-Releases-14131A?style=for-the-badge&logo=github&logoColor=white" alt="APK herunterladen – zur Releases-Seite"></a>
</p>

---

RoomDeck bringt das kostenlose Couch-TV-Design **„Gamers Room“** (auf der Originalseite „Game Room“) als App aufs Android-Handy. Die App zeigt das Design als bearbeitbare Live-Vorschau und führt in **zehn Schritten** durch die Samsung-Einrichtung – vom WLAN bis zum fertigen Design auf dem Fernseher. Die Schritte und das Design wurden aus der öffentlichen Seite, ihrer Design-API und dem offenen Couch-TV-Quellcode reverse-engineered und eigenständig nachgebaut.

Die App ist für Menschen gedacht, die **keinen Computer oder Laptop** besitzen. Wo die Original-Anleitung einen PC braucht (Download, Setup-Programm, Signieren), übernimmt RoomDeck den Teil, der auf dem Handy möglich ist: WLAN-IP anzeigen, die offizielle Helfer-App **Apps2Samsung** laden und prüfen, per Deep Link die Couch-TV-Quelle übergeben und das Design als fertige Couch-TV-Design-Datei exportieren.

Was RoomDeck **nicht** ist: ein Ersatz für den Computer in jedem Punkt. Die eigentliche TV-Installation macht Apps2Samsung, nicht RoomDeck. Automatisches Starten bei jedem Einschalten und eine echte Fernbedienung für den TV brauchen weiterhin einen Rechner zu Hause. Und die App wurde bisher **nicht auf einem echten Handy oder Samsung-TV getestet** – siehe [Hinweis](#hinweis).

---

## Funktionen

| | |
|---|---|
| **Design „Gamers Room“** | Die TV-Oberfläche auf einer 1920 × 1080-Bühne nachgebaut: vier Spiel-Kacheln, große Uhr, drei Batterie-Ringe, „Keep watching“ mit drei Karten und ein App-Ordner mit sechs Kacheln. Skaliert live auf die Handybreite, mit Vollbild-Vorschau. |
| **10 Schritte für Samsung** | Einzeln durchklickbar mit Fortschrittsring, Schritt-Punkten, Häkchen und gespeichertem Fortschritt (auch nach Neustart). Jeder Schritt hat eine eigene Illustration, klare Punkte und passende Aktionen. |
| **Apps2Samsung als Helfer** | Lädt die offizielle Open-Source-APK v3.3.3-beta (ca. 42 MB) von GitHub, prüft sie gegen die bekannte SHA-256-Prüfsumme und öffnet den Android-Installer. |
| **Couch-TV-Quelle per Deep Link** | Übergibt Apps2Samsung den offiziellen Link auf `couch-tv-samsung.wgt` (`apps2samsung://source?url=…`). Kein Suchen, kein Tippen langer URLs. |
| **Anpassen** | Akzentfarbe (Limette, Cyan, Amber, Pink), 12-/24-Stunden-Uhr und Akku-Stände in der Vorschau. Der Akzent landet im Export, Uhrformat und Akkus sind reine Vorschau. |
| **Schnellverknüpfungen** | App-Symbol lange drücken → „Einrichten“ oder „Design“ öffnet die App direkt im richtigen Tab. |
| **Design-Export** | Erzeugt `game-room.roomdeck.json` als bare Couch-TV-Design-JSON v1. „Speichern“ legt sie in `Downloads/RoomDeck` ab, „Teilen“ öffnet das Android-Teilen-Menü, „JSON kopieren“ kopiert sie. |
| **Fernbedienung (Vorschau)** | Steuerkreuz, OK, Home und Zurück bewegen einen Fokusrahmen durch die fünf Widgets und öffnen Detail-Sheets. Mit Tastatur: Pfeiltasten, Enter, Pos1, 1–5. Sendet nichts an einen echten TV. |
| **Offline** | Die komplette Oberfläche steckt im APK. Nach außen geht nur, was du antippst: Helfer-Download, Couch-TV-Link und Couch-TV-Studio. |

---

## Screenshots

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/01-design.jpg" width="100%" alt="RoomDeck Design-Seite: Gamers Room mit TV-Vorschau, Buttons und Widget-Liste"><br><sub>Design-Seite mit TV-Vorschau</sub></td>
    <td align="center" width="50%"><img src="docs/02-setup.jpg" width="100%" alt="RoomDeck Schritt 1 von 10: Mit dem TV-WLAN verbinden"><br><sub>Einrichten: Schritt 1 von 10</sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/03-remote.jpg" width="100%" alt="RoomDeck Fernbedienung: Fokusrahmen im TV-Bild, Steuerkreuz und Widget-Tasten"><br><sub>Fernbedienung als Vorschau</sub></td>
    <td align="center" width="50%"><img src="docs/04-hilfe.jpg" width="100%" alt="RoomDeck Hilfe & Fehlersuche: häufige Probleme wie TV nicht gefunden und Lösungen"><br><sub>Hilfe &amp; Fehlersuche</sub></td>
  </tr>
  <tr>
    <td align="center" colspan="2" width="50%"><img src="docs/05-abschluss.jpg" width="100%" alt="RoomDeck Abschluss-Dialog: Alles erledigt, 10 von 10 Schritten geschafft"><br><sub>Abschluss nach allen 10 Schritten</sub></td>
  </tr>
</table>

Diese Bilder sind echte Screenshots der Web-Oberfläche, aufgenommen in Chromium (360 × 800 px, 2-fache Pixeldichte) aus denselben Dateien, die die Android-WebView im APK lädt. Sie zeigen **kein** Handy und **keinen** Fernseher – ein Lauf auf echter Hardware steht noch aus.

---

## Download

Die Dateien liegen **nur** unter [Releases](../../releases/latest): **`RoomDeck-Studio-5.10.0.apk`** (Fernbedienung und TV-App-Designer mit Vollbild-Editor, Foto-Widget und Info-Widget, 20 neuen Einstellungen (Uhr, Datum, Vignette, Kacheln, Foto, Info, Bildschirmschoner), Rückgängig/Wiederholen, fünf Vorlagen mit Markierung und Tooltips, Ambient-Bildschirmschoner mit Hinweis auf der Vorschau, Wochentag-Datum, Apple-TV-Uhr- und Kachel-Optionen, Fokus-Zoom, 97 Darkify-App-Icons, Musik-Widgets und ArchiveTune-Kachel, etwa 700 KB), **`RoomDeck-TV-3.11.0.wgt`** (TV-App für Samsung-TVs mit Foto-Widget und Diashow, Info-Widget mit Lautstärke, Temperatur, Gefühlt, Wetter, Luftfeuchte, Wind und Uhrzeit sowie °C/°F und Schriftgröße, Ambient-Bildschirmschoner im Uhr-Stil, Apple-TV-Uhrstilen, freistehenden Icons, Fokus-Zoom, Musik-Widgets, vergrößerbarem Glas-Songtext und ArchiveTune-Verknüpfung, etwa 140 KB), **`RoomDeck-4.1.1.apk`** (Einrichtungs-App, unverändert, lädt Apps2Samsung 3.3.3-beta und warnt, wenn noch 3.3.1 installiert ist) sowie im Release 1.1.0 weiterhin `RoomDeck-Bridge-1.0.3.apk`. Updates lassen sich über die frühere Version installieren, weil alle Versionen mit demselben Schlüssel signiert sind. Die Musik-Apps (**RoomDeck Music 1.5.2** fürs Handy und **RoomDeck Music TV 1.5.2** für den Fernseher) liegen im eigenen Release [RoomDeck Music](https://github.com/zzu6404-crypto/roomdeck-music/releases/latest); was neu ist, steht in [music/README.md](music/README.md). Dazu **`RoomDeck-TV-Roku-3.4.0.zip`** für Roku TV (TCL Roku TV, Zimmer „Lounge“, [Anleitung](docs/ROKU.md)).

### Installieren

1. Öffne die [Releases-Seite](../../releases/latest) auf dem Handy und lade `RoomDeck-4.1.1.apk` herunter.
2. Tippe die Datei an. Erlaube die Installation aus dieser Quelle, falls Android fragt. Warnt Google Play Protect, wähle „Trotzdem installieren“.
3. Öffne **RoomDeck** und arbeite die zehn Schritte durch. Die App merkt sich, wo du stehst.
4. In Schritt 2 lädst du **Apps2Samsung** (Helfer-App) herunter und installierst sie. RoomDeck prüft die Datei vorher per SHA-256.
5. Ab Schritt 3 bist du am TV: Entwicklermodus mit der Handy-IP, Neustart, TV in Apps2Samsung verbinden, Couch-TV-Quelle öffnen, mit Samsung anmelden, auf dem TV erlauben, „Autorun Last App“ einschalten.
6. In Schritt 10 speicherst oder teilst du das Design und importierst es im [Couch-TV-Studio](https://couchtv.joshuaseage.com/design/), um es an deinen TV zu senden.

### Was du brauchst

- Android 8 oder neuer, mit WLAN
- Handy und Samsung-TV im selben WLAN
- Samsung-TV ab 2018 (ältere mit Tizen 4.0 sind laut Couch TV zu alt)
- Ein kostenloses Samsung-Konto
- Die Bereitschaft, Apps2Samsung als Helfer zu installieren

---

---

## RoomDeck Bridge – Fernbedienung aus dem Chat

Seit 1.1.0 liegt im selben Release eine zweite APK: **RoomDeck Bridge** (`RoomDeck-Bridge-1.0.3.apk`). Sie macht das Handy zur Fernbedienung für deinen Samsung-TV und verknüpft es mit dem Chat. Für die Steuerung von Hand ohne Chat gibt es in der App den Bereich **Maus** (Touchpad, Klick, Scrollen, Tasten – braucht kein Internet):

1. Bridge installieren und öffnen. Handy und TV müssen im gleichen WLAN sein.
2. „Fernseher suchen“ tippen (oder die IP des TVs eintippen) und verbinden. Beim ersten Mal fragt der TV nach **Zulassen** – mit der Fernbedienung bestätigen.
3. Der Code auf dem Bildschirm ist der Schlüssel: Schick ihn im Chat.
4. Jetzt reicht „Mach lauter“, „Drück OK“, „Öffne YouTube“, „Mach den Fernseher aus“. Die App bleibt im Hintergrund aktiv (Benachrichtigung „RoomDeck Bridge ist bereit“) und führt Befehle in wenigen Sekunden aus.

Kein USB-Kabel, kein Entwicklermodus: Die App nutzt denselben Netzwerk-Remote-Kanal wie Samsungs eigene Fernbedienungs-Apps (Tizen 2016+). Befehle laufen über den kostenlosen Dienst ntfy.sh; der zufällige Code ist der Schlüssel. Lässt sich der TV nicht einschalten, fehlt am TV meist „Power On with Mobile“. Details, Protokoll, Reverse Engineering und Grenzen: [docs/BRIDGE.md](docs/BRIDGE.md).

---

## RoomDeck Studio & RoomDeck TV – Fernbedienung, Design-Editor und Musik-Widgets fürs Handy und den TV

**Roku TV (TCL, Zimmer „Lounge“):** RoomDeck TV 3.4.0 gibt es zusätzlich als eigene, eigenständige **Roku-App** (`RoomDeck-TV-Roku-3.4.0.zip`) – Hintergrund, Uhr, Datum, Kacheln, Hinweiszeile, nativ in BrightScript/SceneGraph, unabhängig von jedem anderen Fernseher (alles im Zip, kein Netz). Installation nur im Entwicklermodus des Roku (Anleitung, Grenzen und Bedienung: [docs/ROKU.md](docs/ROKU.md)). Ein Roku-Kanal kann keine andere App starten und keinen HDMI-Eingang schalten; OK auf einer Kachel zeigt den Weg (Start → Apps → … bzw. Eingänge-Taste).

Seit 1.2.0 gibt es die eigene Glas-Version: **RoomDeck Studio** auf dem Handy (ersetzt RoomDeck Bridge, gleiches Paket, alle alten Funktionen bleiben) und **RoomDeck TV** als App auf dem Samsung-TV. Seit 3.0.0 kommen **zwei Musik-Widgets für RoomDeck Music** dazu: ein Player (Weiter, Zurück, Play/Pause, Stopp) und ein synchroner Songtext, bei dem die aktuelle Zeile hell und dick hervortritt – wie bei Apple Music und Spotify. **Studio 5.0.0** (Release 4.0.0) ist neu gebaut: ruhiges Graphit-Design mit Limetten-Akzent, die Vorschau auf der Seite ist nur noch ein Bild, und alle Einstellungen stecken in einem **Vollbild-Editor** mit flachem Bedienfeld – nichts verstellt sich mehr beim Scrollen. **Studio 5.1.0** (Release 4.1.0) bringt mehr Einstellungen (Uhr-Schriftart und Schatten, Kachel-Stil Dunkel/Hell/Farbig, Kachel-Form, Beschriftung aus, Hintergrund weichzeichnen und Farbton) und eine **Icon-Bibliothek mit 97 App-Icons** aus „Darkify Color“ (Suche, Kategorien, Vorschlag nach App-ID); **RoomDeck TV 3.2.0** stellt alle neuen Optionen dar. **RoomDeck TV 3.2.1** (Release 4.1.1) behebt die hängende Uhr: Sie liest die TV-Zeit (`tizen.time`), tickt über einen sich selbst neu startenden Timer und aktualisiert sich sofort bei jeder Fernbedienungstaste, beim Zurückkehren in die App und bei Zeit- oder Zeitzonenwechsel; **RoomDeck Music TV 1.5.2** macht dasselbe. **Studio 5.2.0 / RoomDeck TV 3.3.0** (Release 4.2.0) bringen die **ArchiveTune-Kachel**: Sie startet ArchiveTune nicht (das ist eine Android-App), sondern verbindet den TV mit ArchiveTunes „Musik zusammen hören“ auf dem Handy und zeigt Player und Songtext als Widgets. **Studio 5.5.0 / RoomDeck TV 3.6.0** (Release 5.5.0) ergänzen den Apple-TV-Stil: Uhr-Stile **TV-Kachel**, **Leuchten**, **Kontur** samt Akzentfarbe und Schrift **Breit**, Kachel-Stil **Apple-TV** (freistehende Icons mit Fokusfläche) sowie Icon-Form (Weich/Rund/Kantig) und Icon-Größe (Klein/Mittel/Groß). **Studio 5.6.0 / RoomDeck TV 3.7.0** (Release 5.6.0) bringen **Rückgängig/Wiederholen** im Vollbild-Editor (auch Strg+Z), vier **Vorlagen** (Apple-TV, Neon, Kino, Ruhig), **Schnell-Stile** für die Uhr und den **Fokus-Zoom** (fokussierte Kachel wächst und hebt sich ab, die anderen treten zurück). **Studio 5.7.0 / RoomDeck TV 3.8.0** (Release 5.7.0) bringen den **Ambient-Bildschirmschoner** (nach 1, 3, 5 oder 10 Minuten ohne Taste eine riesige Uhr über dem langsam wandernden Hintergrund; jede Taste weckt), die Vorlage **Ambient** und das Datum **Nur Wochentag**. **Studio 5.8.0 / RoomDeck TV 3.9.0** (Release 5.8.0) sind Feinschliff: Der Schoner übernimmt den Uhr-Stil (Serif, Mono, Breit, Neon-Leuchten, Kontur), die Studio-Vorschau zeigt ein **Ambient-Schild** mit der Minutenzeit, und die gerade aktive **Vorlage** ist markiert.

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/musik-widgets-tv.jpg" width="100%" alt="RoomDeck TV mit Uhr, Datum, Kacheln, Musik-Player-Widget und Songtext-Widget mit heller aktiver Zeile"><br><sub>RoomDeck TV 3.0.1: Player- und Songtext-Widget (Mock-Handy, echte Uhrzeit)</sub></td>
    <td align="center" width="50%"><img src="docs/musik-widgets-tv-optionen.jpg" width="100%" alt="RoomDeck TV mit dunklem Player ohne Cover und Fortschritt, zwei Knöpfen und Songtext in Gold mit klarem Stil"><br><sub>Andere Widget-Optionen: dunkel, Gold, ohne Cover/Fortschritt, nur Weiter &amp; Stopp, klarer Songtext-Stil</sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/musik-widget-steuerung.jpg" width="100%" alt="Player-Widget mit großem Bereich Steuerung: große runde Knöpfe für Zurück, Play/Pause, Weiter und Stopp"><br><sub>3.0.1 „Größter Bereich: Steuerung“ – die Knöpfe werden groß</sub></td>
    <td align="center" width="50%"><img src="docs/musik-widget-fortschritt.jpg" width="100%" alt="Player-Widget mit großem Bereich Fortschritt: große Zeit 0:11, dicker Balken, kleine Knöpfe"><br><sub>3.0.1 „Größter Bereich: Fortschritt“ – große Zeit und dicker Balken</sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/studio-5-tv-app.png" width="300" alt="RoomDeck Studio 5.0.0: TV-App-Seite mit Vorschau (nur Bild), Knopf Im Vollbild bearbeiten und Baustein-Leiste"><br><sub>Studio 5.0.0: Dein TV-Bild (nur Bild) und Baustein-Leiste</sub></td>
    <td align="center" width="50%"><img src="docs/studio-5-vollbild.png" width="300" alt="RoomDeck Studio 5.0.0: Vollbild-Editor mit großer Bühne, Baustein-Leiste und flachem Bedienfeld für die Uhr"><br><sub>Vollbild-Editor: Uhr, flaches Bedienfeld, −/+ statt Regler</sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/studio-5-player.png" width="300" alt="RoomDeck Studio 5.0.0: Player-Baustein im Vollbild-Editor mit Breite, Höhe und Deckkraft per −/+"><br><sub>Player im Vollbild-Editor: Breite, Höhe, Deckkraft per −/+</sub></td>
    <td align="center" width="50%"><img src="docs/studio-5-songtext.png" width="300" alt="RoomDeck Studio 5.0.0: Songtext-Baustein im Vollbild-Editor mit Ecken, Ausrichtung und Songtitel an/aus"><br><sub>Songtext im Vollbild-Editor: alle Optionen flach</sub></td>
  </tr>
</table>

Diese Bilder sind echte Screenshots der Web-Oberflächen in Chromium (390 × 844 px, 2-fache Pixeldichte); der Player und der Songtext sind mit einem Demo-Titel bzw. einem Mock-Handy-Server befüllt. Die TV-Screenshots zeigen RoomDeck TV 3.1.2, die Studio-Bilder Studio 5.0.0.

**RoomDeck Studio (Handy)**

- **Start:** Fernseher suchen/verbinden, Schnellstart (YouTube, PS5, RoomDeck TV), Fernbedienung (Power, Lauter/Leiser, Stumm, Steuerkreuz mit OK, Home, Zurück, Quelle, Menü, Play/Pause) und **Touchpad & Maus** (bekannte Maus-Seite, braucht kein Internet).
- **TV-App mit Vorschau (nur Bild):** Code der TV-App eintragen; **„Dein TV-Bild“** zeigt als 16:9-Bild, wie es auf dem Fernseher aussieht (Hintergrund, Abdunkeln, Uhr, Datum, Kacheln, TV-Code, Musik-Widgets). **Die Vorschau ist nur ein Bild** – Scrollen oder Wischen darüber ändert nichts. Darunter liegt die **Baustein-Leiste**: Uhr, Datum, Kacheln, Player, Songtext, Hintergrund und TV-Code, jeder mit An/Aus-Punkt und Kurzstatus. Ein Tipp auf einen Baustein öffnet den Vollbild-Editor mit genau diesem Baustein; „Im Vollbild bearbeiten“ öffnet ihn mit dem zuletzt gewählten.
- **Vollbild-Editor:** Bildschirmfüllender Editor mit großer 16:9-Bühne, Baustein-Leiste und darunter (auf breiten Bildschirmen daneben) einem **flachen Bedienfeld** – alle Einstellungen des gewählten Bausteins ohne Untermenüs. **Nur hier** lassen sich Uhr, Datum, Kacheln, Player und Songtext mit dem Finger verschieben und an der **Ecke unten rechts** größer oder kleiner ziehen. „Fertig“ schließt den Editor; **„An TV senden“** gibt es im Editor und auf der TV-App-Seite.
- **Nichts verstellt sich beim Scrollen:** Es gibt keine Schieberegler mehr. Zahlen (Uhr-Größe 40–260 %, Uhr-Breite 60–200 %, Datum 50–250 %, Größe, Deckkraft und Schriftgröße der Musik-Widgets) stellt man mit **−/+ Schaltflächen** ein (gedrückt halten wiederholt, 44 px Ziel); Farben und Schalter reagieren nur auf Tippen. Scrollen über Vorschau, Leiste oder Bedienfeld ändert keine Einstellung.
- **Musik-Widgets für RoomDeck Music:** Im Baustein **Player** oder **Songtext** schaltest du zwei Widgets ein, die du im Vollbild-Editor **mit dem Finger verschiebst**: den **Player** (Cover, Titel, Interpret, Fortschritt, Weiter/Zurück/Play-Pause/Stopp) und den **Songtext** (aktuelle Zeile hell, fett und größer, andere gedimmt und leicht unscharf, automatisch zentriert). Vorschau mit Demo-Titel „Mitternachtslicht“. Anpassbar: Größe (Breite/Höhe), Deckkraft (40–100 %), Hintergrund (Glas, Dunkel, Transparent), Textfarbe (Weiß, Warm, Eis, Mint, Rosé, Gold), Akzentfarbe (10 Farben für Fortschritt, Play-Knopf und Leuchten), Ecken (Weich, Rund, Kantig), Cover an/aus, Fortschritt an/aus, Steuerung (Alle / Nur Weiter & Stopp / Keine), Ausrichtung (Links/Mitte); beim Songtext zusätzlich Schriftgröße (28–72 px), Schriftstil **Sanft (Apple Music)** mit Unschärfe oder **Klar (Spotify)** ohne, Songtitel oben an/aus und eigene Akzentfarbe. **„Musik-Widgets zurücksetzen“** steht im Player- und im Songtext-Bedienfeld und stellt die Standardwerte wieder her (beide aus). Alles landet als `music`-Objekt im Design-JSON (v2) und wird mit **An TV senden** an RoomDeck TV übertragen.
- **Viel mehr Einstellungen:** 8 Hintergründe (Aurora, Mitternacht, Abendrot, Ozean, Wald, Glut, Blüte, Frost) oder eigenes Foto; **Abdunkeln** (Aus, Leicht, Stark); **Textfarbe** für Uhr und Datum (Weiß, Warm, Eis, Mint, Rosé, Gold); **Uhr** an/aus, 24 oder 12 Stunden mit AM/PM, Sekunden an/aus; **Datum** Aus, Kurz („Do., 24. Dez.“), Lang („Donnerstag, 24. Dezember“) oder Zahlen („24.12.2026“); Kacheln (YouTube, PS5/HDMI 1–4, eigene Apps mit App-ID), Icon je Kachel, Reihenfolge, **Kachel-Größe** Klein/Mittel/Groß, **Ausrichtung** Links/Mitte, **TV-Code ausblendbar**.
- **TV-Einstellungen direkt:** Knöpfe für Bildmodus, Bildformat, Tools, Einstellungen, Art Mode, Untertitel, Info und Quelle senden die echten Samsung-Tasten an den TV (genau einmal pro Tipp) – die Menüs gehen direkt auf, du musst nicht in anderen Menüs suchen.
- **Apps vom Fernseher laden:** Studio fragt die installierte App-Liste ab (`ed.installedApp.get`) und macht per Tipp Kacheln daraus. Ehrlich: viele neuere Samsung-TVs antworten darauf nicht (nur ältere Tizen-Geräte) – dann erscheint ein Hinweis, und du trägst die App-ID von Hand ein.
- **ArchiveTune-Kachel:** Im Baustein **Kacheln** fügt **+ ArchiveTune** eine Kachel hinzu. Im Kachel-Editor fügst du den **ArchiveTune-Link** ein (aus ArchiveTune auf dem Handy: *Musik zusammen hören* → Sitzung starten → Link kopieren). Studio prüft den Link und schickt die Kachel mit dem Design an den TV. Die Kachel startet ArchiveTune nicht – sie verbindet den TV mit der Sitzung auf dem Handy.
- **Chat:** der bisherige Chat-Code, Selbsttest, Kamera-Blick und Log.
- **PS5:** startet RoomDeck TV auf dem TV und öffnet dort den gewählten HDMI-Eingang; ohne TV-Code geht die Quellenliste auf.

**RoomDeck TV (Samsung-TV, Tizen)**

- Glas-Startbildschirm mit **frei platzierbarer und skalierbarer Uhr und Datum** (Position und Größe kommen aus dem Design), Farben Weiß/Warm/Eis/Mint/Rosé/Gold, Sekunden, Datum auch als Zahlen; Steuerung mit der TV-Fernbedienung (Pfeile, OK, Zurück).
- **Musik-Widgets für RoomDeck Music:** Player- und Songtext-Widget frei platzierbar, mit allen Optionen aus Studio. Der Player zeigt Cover, Titel, Interpret, Fortschrittsbalken in der Akzentfarbe, Zeiten und die Knöpfe Zurück, Play/Pause, Weiter, Stopp; der Songtext zeigt die zeitgestempelten Zeilen, hebt die aktuelle Zeile hell und fett hervor, dimmt und blurrt die anderen (Stil „Sanft“) bzw. lässt sie klar (Stil „Klar“), zentriert sie automatisch und zeigt für Instrumental-Pausen drei pulsierende Punkte. Fehlt ein synchroner Songtext, steht dort „Kein synchroner Songtext für diesen Titel.“
- **Musik-Widgets nur bei Musik:** Player und Songtext erscheinen nur, solange ein Titel geladen ist (auch pausiert). Ohne Titel, nach dem Stoppen, bei nicht gekoppeltem oder nicht erreichbarem Handy sind beide ausgeblendet – Uhr, Datum und Kacheln bekommen den Platz zurück.
- **Songtext vergrößern wie ein Video:** Fokussiere das Songtext-Widget mit den Pfeiltasten und drücke **OK** (oder tippe darauf). Es wächst mit einer kurzen Animation fast auf den ganzen Bildschirm (40 px Rand, Glasfläche mit sichtbarer Kante); Hintergrundbild und Kacheln bleiben dahinter sichtbar, sind aber verschwommen. Die aktuelle Zeile steht groß (72 px) und mittig, unten rechts steht **Verkleinern**. Noch einmal **OK** oder **Zurück** verkleinert wieder; endet der Titel, klappt es von selbst zu.
- **RoomDeck-Music-Kopplung:** In der Handy-App **RoomDeck Music 1.5.0** unter **TV → 3 · RoomDeck TV** den TV-Code eingeben. Solange die App spielt – auch im Hintergrund oder bei ausgeschaltetem Bildschirm –, schickt sie den Spielstand samt Wiedergabegeschwindigkeit an ihren lokalen Server (`/tvnow`); die TV-App fragt jede Sekunde ab und rechnet die Position mit dem eigenen Empfangszeitpunkt und der Uhr-Differenz weiter, damit der Songtext zur Stelle im Song passt. Knopfdrücke am TV gehen als Befehle zurück (`/tvnowcmd`: Weiter, Zurück, Play/Pause, Stopp). Ist das Handy nicht erreichbar, verschwinden die Widgets und kommen zurück, sobald es wieder antwortet.
- **Fernbedienung mit 2D-Fokus:** Die Pfeiltasten wechseln frei zwischen Kacheln, Player-Knöpfen und dem Songtext-Widget (links/rechts innerhalb der Knopfreihe, hoch/runter zwischen Widget und Kacheln), **OK** aktiviert, der Fokus-Ring bleibt auch erhalten, wenn die Widgets neu aufgebaut werden. Ist der Songtext vergrößert, bleibt nur er fokussiert.
- Kacheln in drei Größen, linksbündig oder mittig; TV-Code oben rechts lässt sich ausblenden. Ältere Designs (Uhr „big/small/off“) werden automatisch umgerechnet; Designs ohne `music` zeigen keine Musik-Widgets.
- **ArchiveTune-Verknüpfung:** Eine Kachel der Art „ArchiveTune“ verbindet den TV per WLAN mit der „Musik zusammen hören“-Sitzung der Handy-App ArchiveTune (WebSocket auf dem Handy, Port aus dem Link, Standard 42117). Oben steht eine Statuszeile („ArchiveTune · verbunden“, „verbinde …“, „warte auf Freigabe im Handy“, „nicht erreichbar – versuche weiter“); die Player- und Songtext-Widgets zeigen, was ArchiveTune spielt – auch wenn diese Widgets im Design ausgeschaltet sind. Der Songtext kommt wie bei RoomDeck Music von LRCLIB. **Zurück** schließt die Ansicht; bricht die Verbindung ab, versucht der TV es alle 4 Sekunden neu.
- Kacheln starten Tizen-Apps; HDMI-Kacheln zeigen den Eingang direkt im Vollbild (Zurück schließt).
- Oben rechts steht der TV-Code. Das Handy schickt das Design über ntfy.sh und einen kleinen WLAN-Server in der Studio-App; die TV-App speichert es und zeigt es auch ohne Handy wieder an.

Die Auswertung der fünf Vorbilder (CleanFrame, Couch TV, TizenBrew, samsungtvws, Apps2Samsung) steht in [docs/VORBILDER.md](docs/VORBILDER.md).

**Installieren**

1. `RoomDeck-Studio-5.2.0.apk` auf dem Handy installieren (über RoomDeck Studio 2.x/3.x/4.x oder Bridge installieren – gleicher Schlüssel, Daten bleiben).
2. `RoomDeck-TV-3.3.0.wgt` herunterladen (die Datei bleibt in „Downloads“).
3. In **Apps2Samsung** (v3.3.3-beta) „Install a file…“ wählen und die `.wgt` auswählen; Apps2Samsung signiert und installiert sie. Alternativ die Quell-URL in Apps2Samsung eintragen. Auf dem App-Blatt **„Unter neuer Paket-ID installieren“ ausgeschaltet lassen**. Unter **Einstellungen → Installieren → Signierung** **„Tizen certificate“** wählen – dein 2017er-TV (Tizen 3.0) nimmt die alte Tizen-CA an (gültig bis 01.01.2027), aber keine neu ausgestellten Samsung-Zertifikate. Details: [docs/FEHLER-118.md](docs/FEHLER-118.md).
4. RoomDeck TV auf dem TV öffnen → Code oben rechts. In Studio unten auf **TV-App**, Code eingeben, **Im Vollbild bearbeiten** (oder einen Baustein in der Leiste antippen), Design wählen, **An TV senden**.
5. **Meldet der TV beim Aktualisieren „Die installierte Kopie wurde mit einem anderen Zertifikat signiert“** (Dialog „RoomDeck-TV ersetzen?“): Apps2Samsung signiert die `.wgt` für jeden Fernseher neu – tippe auf **„Entfernen und installieren“** (die alte Kopie und ihre Daten auf dem TV werden gelöscht) und trage den neuen TV-Code in Studio ein. In Apps2Samsung unter **Einstellungen → Installieren** die Option **„Immer neues Zertifikat“** ausschalten, dann bleiben spätere Updates ohne Nachfrage.
6. **Musik-Widgets:** In Studio unter **TV-App** auf **Im Vollbild bearbeiten** tippen, in der Leiste **Player** oder **Songtext** wählen und den Baustein einschalten. Im Bild mit dem Finger verschieben und an der **Ecke unten rechts** größer oder kleiner ziehen; die Zahlen stellst du mit **−/+** ein (gedrückt halten wiederholt). Beim Player wählst du unter **Größter Bereich**, was am meisten Platz bekommt: Titel & Cover, Steuerung (Weiter/Stopp) oder Fortschritt (wo im Song). Dann **An TV senden**. In **RoomDeck Music 1.5.0** auf dem Handy unter **TV → 3 · RoomDeck TV** den TV-Code eingeben und verbinden. Die Musik spielt weiter, wenn du die App verlässt oder den Bildschirm ausschaltest; RoomDeck Music zeigt dafür eine Benachrichtigung mit Play/Pause, Weiter und Zurück.
7. **ArchiveTune auf dem TV:** In ArchiveTune auf dem Handy **Musik zusammen hören** (Listen Together) öffnen und eine Sitzung starten; ArchiveTune zeigt dann einen Link (beginnt mit `archivetune://together?...`). In Studio unter **TV-App → Im Vollbild bearbeiten → Kacheln → + ArchiveTune** antippen, den Link in **ArchiveTune-Link** einfügen, **Fertig** und **An TV senden**. Am TV die Kachel **ArchiveTune** mit **OK** öffnen: Der TV verbindet sich mit der Sitzung und zeigt Player und Songtext als Widgets. **Zurück** schließt die Ansicht. Die Steuerknöpfe erscheinen nur, wenn in ArchiveTune „Gäste dürfen steuern“ eingeschaltet ist.
8. Damit RoomDeck TV nach dem Einschalten von selbst kommt: in Apps2Samsung bzw. am TV „Autorun Last App“ einsetzen (wie bei Couch TV).

**Wenn Apps2Samsung `install failed[118]` meldet:** Die Ursache ist gefunden (Untersuchung mit Quellen: [docs/FEHLER-118.md](docs/FEHLER-118.md)). Tizen-TV-Paket-IDs müssen aus **genau 10 alphanumerischen Zeichen** bestehen. Die alten IDs `roomdecktv3` (11) und `roomdeckmusictv3` (16) waren ungültig; dein UE55M6399 brach deshalb direkt nach `install start` in etwa 0,4 s mit `install failed[118]` ab, ohne `installing[…]`. Die Zufalls-IDs aus Apps2Samsung (`ZO5f4f49b34C2ecR.home`, `PoKa1ridstO.home`, `QgqfO0nbdZy.home`) hatten dieselbe Länge wie die alte ID und waren damit ebenfalls ungültig. Behoben in **RoomDeck TV 3.1.2** (`roomdecktv` / `roomdecktv.home`) und **RoomDeck Music TV 1.4.2** (`roomdeckmt` / `roomdeckmt.home`). So installierst du: (1) **Apps2Samsung 3.3.3-beta** verwenden; (2) unter **Einstellungen → Installieren → Signierung** **„Tizen certificate“** wählen (nicht Samsung – die 2025er Samsung-Root-CA kennen 2017er-TVs nicht); (3) auf dem App-Blatt **„Unter neuer Paket-ID installieren“ ausschalten**; (4) alte Kopien am TV löschen und `RoomDeck-TV-3.1.2.wgt` bzw. `RoomDeck-Music-TV-1.4.2.wgt` installieren; (5) im Protokoll muss `app_id[roomdecktv.home]` bzw. `app_id[roomdeckmt.home]` stehen, gefolgt von `installing[…]`. Erscheint 118 erst **nach** `installing[…]`: rund 250 MB Platz am TV schaffen und Datum/Uhrzeit prüfen. Ohne deinen Fernseher kann ich den letzten Schritt nicht testen.

**Ehrlich gesagt:** Studio 5.2.0 und RoomDeck TV 3.3.0 sind gebaut und im Browser getestet; auf einem echten Handy und einem echten Samsung-TV liefen sie noch nicht. Die ArchiveTune-Verbindung ist gegen einen nachgebauten Sitzungs-Server geprüft (Nachrichtenformat aus ArchiveTunes Quelltext), nicht gegen die echte ArchiveTune-App. Was genau geprüft wurde, steht in [docs/STUDIO.md](docs/STUDIO.md) und [docs/PRUEFUNG.md](docs/PRUEFUNG.md).

---

### Änderungen

**4.2.0** (RoomDeck Studio 5.2.0, RoomDeck TV 3.3.0; RoomDeck 4.1.1 unverändert)

- **ArchiveTune-Kachel in RoomDeck TV 3.3.0:** Eine neue Kachel-Art „ArchiveTune“ verbindet den TV mit der „Musik zusammen hören“-Sitzung (Listen Together) der Handy-App ArchiveTune. Der TV sendet dafür `client_hello` über einen WebSocket an das Handy (`ws://<handy>:<port>/together`) und zeigt aus den alle 0,5 Sekunden eintreffenden Sitzungsdaten Titel, Interpret, Cover, Fortschritt und Dauer in den bekannten Player- und Songtext-Widgets; den zeitgestempelten Songtext holt der TV wie RoomDeck Music von LRCLIB. Steuerknöpfe (Zurück, Play/Pause, Weiter) sendet der TV nur, wenn der Host in ArchiveTune „Gäste dürfen steuern“ erlaubt hat. Oben zeigt eine Statuszeile den Zustand (verbinde, warte auf Freigabe, verbunden, nicht erreichbar, beendet); **Zurück** schließt die Ansicht, bei Verbindungsabbruch versucht der TV es alle 4 Sekunden neu. Die Widgets erscheinen beim Öffnen der Kachel auch dann, wenn sie im Design ausgeschaltet sind.
- **RoomDeck Studio 5.2.0 (versionCode 13):** Kacheln-Baustein mit **+ ArchiveTune**, Kachel-Editor mit Feld **ArchiveTune-Link** (Prüfung des Links vor dem Speichern und vor dem Senden), ArchiveTune-Icon, Design-JSON: Kachel `{kind:"at", link:"…"}` in `tiles`; alte Designs bleiben gültig.
- **Geprüft:** neuer `node scratch/at-check.js` **30 passed, 0 failed** (Studio-Kachel, Link-Prüfung, WebSocket-Handshake, Widgets, Songtext, Steuerung nur mit Erlaubnis, Zurück, Neuverbinden, Freigabe, Kick); Regression `node scratch/test.js` **ALL UI CHECKS OK (185)**, `scratch/studio-check.js` 18/18, `scratch/clock-check.js` 18/18.
- **Ehrliche Grenze:** Kein echtes Handy, kein echter TV; ArchiveTune wurde nicht als App ausgeführt – der Test nutzt einen nachgebauten Sitzungs-Server nach dem Nachrichtenformat aus ArchiveTunes Quelltext (`TogetherServer.kt`, `TogetherClient.kt`, v16.1.0). Ob die echte ArchiveTune-App den TV als Gast annimmt und ob LRCLIB auch auf dem TV erreichbar ist, zeigt erst das Gerät.

**4.0.0** (RoomDeck Studio 5.0.0, RoomDeck TV 3.1.2, RoomDeck 3.1.2; dazu RoomDeck Music 1.5.0 und RoomDeck Music TV 1.5.0 im eigenen Release)

- **Studio 5.0.0 neu gebaut:** ruhiges Graphit-Design mit einer Limetten-Akzentfarbe (`#9cff8f`), Inter, tabellarische Zahlen, sichtbare Auswahlzustände; keine lila/blauen Verläufe, Glows oder Hintergrund-Blobs mehr.
- **Vorschau ist nur ein Bild:** Auf der TV-App-Seite gibt es keine Schieberegler und keine ziehbare Vorschau mehr. Scrollen oder Wischen über Vorschau, Baustein-Leiste und Bedienfeld ändert keine Einstellung (mit Wheel- und Touch-Gesten geprüft).
- **Vollbild-Editor:** „Im Vollbild bearbeiten“ (oder ein Tipp auf einen Baustein) öffnet einen bildschirmfüllenden Editor mit großer 16:9-Bühne, Baustein-Leiste (Uhr, Datum, Kacheln, Player, Songtext, Hintergrund, TV-Code) und flachem Bedienfeld ohne Untermenüs. Verschieben und Größe ändern geht nur hier; Zahlen mit **−/+** (gedrückt halten wiederholt), Farben und Schalter per Tipp.
- **Alles Bisherige bleibt:** Fernbedienung, Schnellstart, Touchpad, Kachel-Editor, TV-Einstellungen (jetzt genau ein Befehl pro Tipp), Apps vom Fernseher, Chat, Musik-Widgets, Senden. Design-JSON (v2) und Defaults sind unverändert; RoomDeck TV 3.1.2 funktioniert weiter.
- **RoomDeck Music 1.5.0 & Music TV 1.5.0** (eigenes Release): eigene Musik-TV-Oberfläche, Vollbild-Songtext mit Ticker, Now-Playing in beide Richtungen, „Auf TV“ überträgt die Wiedergabe und der Ton kommt aus dem Fernseher, „Aufs Handy holen“ zurück. Einzelheiten im [RoomDeck-Music-Release](https://github.com/zzu6404-crypto/roomdeck-music/releases/latest).
- RoomDeck Studio 5.0.0 (versionCode 11), RoomDeck TV 3.1.2 (unverändert), RoomDeck 3.1.2 (unverändert).
- Geprüft: 185 Browser-Prüfungen (111 Studio inkl. Vollbild-Editor, −/+, Scroll-Sicherheit; 74 RoomDeck TV unverändert), 16 824 CSS-Werte mit 0 Unterschieden, Musik-Tests 43 + 164 grün; Builds signiert (Signer `1ac986fe…f019b66`). Kein Gerätetest – auf echtem Handy und Samsung-TV stehen Studio 5.0.0 und RoomDeck TV 3.1.2 noch aus.

**3.1.2** (RoomDeck TV 3.1.2, RoomDeck Music 1.4.2, RoomDeck Music TV 1.4.2, RoomDeck 3.1.2; Studio bleibt 4.2.0)

- **Fehler 118 gefunden – Paket-IDs waren zu lang:** Tizen-TV-Paket-IDs müssen genau 10 alphanumerische Zeichen haben. `roomdecktv3` (11) und `roomdeckmusictv3` (16) waren ungültig; dein TV brach deshalb nach `install start` in ~0,4 s mit `install failed[118]` ab, ohne `installing[…]`. Apps2Samsung erkennt nacktes 118 als Paket-ID-Konflikt und vergibt eine Zufalls-ID mit gleicher Länge (`RandomId(oldPackageId.Length)`) – deshalb blieb auch jede Wiederholung ungültig. Jetzt: `roomdecktv` / `roomdecktv.home` (RoomDeck TV 3.1.2) und `roomdeckmt` / `roomdeckmt.home` (RoomDeck Music TV 1.4.2), je 10 Zeichen. Am App-Code ändert sich nichts.
- **2017er-TVs und Zertifikate:** Samsung hat die Root-CA gewechselt; 2017er-Sets (Tizen 3.0) lehnen neu ausgestellte Samsung-Zertifikate ab. In Apps2Samsung unter **Einstellungen → Installieren → Signierung** **„Tizen certificate“** wählen (alte CA, gültig bis 01.01.2027). Die vollständige Beweiskette steht in [docs/FEHLER-118.md](docs/FEHLER-118.md).
- **Hilfetexte korrigiert:** RoomDeck 3.1.2 und RoomDeck Music 1.4.2 nennen die neue Ursache, die neuen IDs und die Zertifikatsart; die frühere Erklärung (SHA-512/3.3.1) war für deinen Tizen-3.0-TV nicht zutreffend.
- RoomDeck Music 1.4.2 (versionCode 9, enthält die neue TV-WGT), RoomDeck 3.1.2 (versionCode 13), RoomDeck TV 3.1.2, RoomDeck Music TV 1.4.2; RoomDeck Studio 4.2.0 unverändert.

**3.1.1** (RoomDeck TV 3.1.1, RoomDeck Music 1.4.1, RoomDeck 3.1.1; Studio bleibt 4.2.0)

- **Handy-Musik spielt wieder (RoomDeck Music 1.4.1):** Der Vordergrunddienst `PlaybackService` hatte selbst Audio-Fokus angefordert (`AUDIOFOCUS_GAIN`). Android gab daraufhin dem WebView-`<audio>` den Fokusverlust (LOSS), das Audio pausierte, die App meldete „pausiert“, der Dienst gab den Fokus frei – bei jedem Druck auf Play spielte der Titel deshalb nur etwa eine Millisekunde. Alle Fokus-Aufrufe sind entfernt; den Fokus hält jetzt allein das Audio-Element, wie bei jeder Web-Musik-App. MediaSession, Benachrichtigung, Aufweck- und WLAN-Sperre bleiben.
- **RoomDeck Music TV 1.4.1 für deinen Fernseher gebaut:** Der UE55M6399 läuft auf der T-KTS-Platine (KantS, 2017) mit **Tizen 3.0 und Chromium M47**. M47 kennt keine CSS-Variablen (`var(--…)`) und kein Flex-`gap`; die gemeinsame `app.css` nutzt aber 131 Variablen-Stellen für Akzent, Radius, Glas und das helle Perl-Theme. Der TV-Build übersetzt sie jetzt beim Bauen in statisches CSS (676 Zusatzregeln, 16 824 geprüfte Werte stimmen mit der Variablen-Fassung überein), ergänzt Abstände ohne `gap` und malt den Fortschrittsbalken ohne `var(--p)` per JavaScript. Bei App installiert die App weiterhin die normale CSS-Fassung.
- **RoomDeck TV 3.1.1:** Versionsstand für deinen Fernseher (Tizen 2.4 WebKit und Tizen 3.0 / Chromium M47); Oberfläche unverändert, weiterhin ohne CSS-Variablen, `gap`, Grid oder `backdrop-filter`.
- **RoomDeck 3.1.1:** Liest die installierte Apps2Samsung-Version und warnt sichtbar, wenn noch 3.3.1 läuft („Auf 3.3.3-beta aktualisieren“); die Hilfe hat einen Abschnitt „Fehler 118“ mit der Zufalls-Paket-ID aus deinem Protokoll.
- RoomDeck Music 1.4.1 (versionCode 8), RoomDeck 3.1.1 (versionCode 12), RoomDeck TV 3.1.1, RoomDeck Studio 4.2.0 (versionCode 10, unverändert dieselbe APK).

**3.1.0** (Studio 4.2.0, RoomDeck TV 3.1.0, RoomDeck Music 1.4.0, RoomDeck 3.1.0)

- **TV-Apps komplett neu verpackt (Fehler 118):** RoomDeck TV 3.1.0 (`roomdecktv3`, App-ID `roomdecktv3.home`, `<name>RoomDeckTV</name>`) und RoomDeck Music TV 1.4.0 (`roomdeckmusictv3`, App-ID `roomdeckmusictv3.home`, `<name>RoomDeckMusicTV</name>`) haben neue, kleingeschriebene Paket-IDs, Namen ohne Leerzeichen, `required_version="2.4"` und nur öffentliche Rechte. RoomDeck 3.1.0 lädt als Helfer **Apps2Samsung v3.3.3-beta** (ca. 42 MB, prüft SHA-256 `ea272ff1…`), RoomDeck Music 1.4.0 öffnet dieselbe Version im Browser; denn v3.3.1 beim Anlegen einer neuen Paket-ID mit SHA-512 signierte und Tizen 2.4 das ablehnt. Ohne deinen Fernseher ist nicht beweisbar, ob 118 damit verschwindet.
- **Widgets nur bei Musik:** Player und Songtext sind nur sichtbar, solange ein Titel geladen ist (auch pausiert). Ohne Titel, nach Stopp, ohne Kopplung oder wenn das Handy nicht antwortet, sind beide ausgeblendet; Uhr, Datum und Kacheln bleiben.
- **Songtext vergrößern:** Songtext-Widget mit den Pfeilen fokussieren und **OK** drücken (oder antippen): Es wächst zu einem Glas-Panel fast über den ganzen Bildschirm (40 px Rand, 64 px Ecken), die Zeile steht in 72 px mittig, Hintergrund und Kacheln sind dahinter verschwommen sichtbar. **OK** oder **Zurück** verkleinert wieder; das Widget zeigt dann den Chip „Vergrößern“ bzw. „Verkleinern“.
- **Songtext bleibt synchron:** RoomDeck TV übernimmt die Wiedergabegeschwindigkeit (`rate`) und rechnet die Position ab dem Empfangszeitpunkt weiter; RoomDeck Music 1.4.0 meldet Spielstand, Position und Geschwindigkeit direkt beim Abspielen, Pausieren, Spulen und Tempowechsel.
- **Hintergrund-Wiedergabe (RoomDeck Music 1.4.0):** Ein Vordergrunddienst mit Benachrichtigung (Play/Pause, Weiter, Zurück), MediaSession, Aufweck-Sperre und WLAN-Sperre hält die Wiedergabe am Leben, wenn du die App verlässt oder der Bildschirm ausgeht. Die Zurück-Taste schiebt die App in den Hintergrund statt sie zu schließen. Titel werden beim Stoppen entladen, damit die TV-Widgets verschwinden.
- RoomDeck Studio 4.2.0 (versionCode 10, unverändert neu gebaut), RoomDeck TV 3.1.0, RoomDeck Music 1.4.0 (versionCode 7), RoomDeck 3.1.0 (versionCode 11).

**3.0.2** (Studio 4.2.0, RoomDeck TV 3.0.2, dazu RoomDeck Music 1.3.2)

- **Uhr & Datum frei gestalten:** Uhr und Datum lassen sich jetzt wie die Musik-Widgets an der **Ecke unten rechts** ziehen (Uhr: nach unten größer, nach rechts breiter) und mit Reglern einstellen. Neu ist **Uhr-Breite** (60–200 %): damit wird die Uhr länglich. **Getrennt / Zusammen:** Auf „Zusammen (ein Block)“ steht das Datum mit festem, proportionalem Abstand mittig unter der Uhr und wandert mit; ein Fingerzug verschiebt den ganzen Block.
- **Kacheln (Apps) mehr anpassen:** Neue Größe **Riesig**: eine große App-Kachel pro Bild, mit ◀ ▶ scrollt der TV durch die anderen Apps. Die Kacheln lassen sich im Vorschau-Bild mit dem Finger verschieben oder über die Regler **Kacheln seitlich / höher / tiefer**; dazu weiter Klein / Mittel / Groß und Links / Mitte.
- **TV-Installation (Fehler 118):** `RoomDeck-TV-3.0.2.wgt` und `RoomDeck-Music-TV-1.3.2.wgt` haben jetzt eine kleingeschriebene Paket-ID und nur noch öffentliche Rechte (RoomDeck Music TV braucht nur Internet). Das ist der Versuch, `install failed[118]` von Apps2Samsung zu beheben. Ob es hilft, ist offen – auf einem TV nicht geprüft.
- RoomDeck Studio 4.2.0 (versionCode 10), RoomDeck TV 3.0.2; RoomDeck-3.0.0.apk unverändert im Release. RoomDeck Music 1.3.2 enthält nur die neue TV-WGT (Handy-App wie 1.3.1).

**3.0.1** (Studio 4.1.0, RoomDeck TV 3.0.1, dazu RoomDeck Music 1.3.1)

- **Songtext auf dem TV bleibt synchron:** RoomDeck TV rechnet die Spielposition jetzt ab dem eigenen Empfangszeitpunkt hoch und gleicht den Uhren-Unterschied zwischen Handy und TV aus (vorher konnte eine falsch gehende TV-Uhr den Songtext auf der ersten Zeile festhalten). Die Handy-App schickt den Spielstand alle 0,7 s und meldet „spielt“ direkt über den Audio-Zustand.
- **Musik-Widgets frei gestalten:** Beide Widgets lassen sich in der Studio-Vorschau an der **Ecke unten rechts** größer oder kleiner ziehen (Breite 300–1920 px, Höhe 120/200–1080 px, auch per Regler). Beim Player wählst du unter **Größter Bereich**, was dominiert: **Titel & Cover**, **Steuerung (Weiter/Stopp)** mit großen runden Knöpfen oder **Fortschritt (wo im Song)** mit großer Zeit und dickem Balken.
- **Handy-App (RoomDeck Music 1.3.1):** Auf Android 15+ liegt die Oberfläche jetzt zwischen Status- und Navigationsleiste, statt halb darunter zu verschwinden.
- RoomDeck Studio 4.1.0 (versionCode 9), RoomDeck TV 3.0.1; RoomDeck-3.0.0.apk unverändert im Release.

**3.0.0** (Studio 4.0.0, RoomDeck TV 3.0.0)
- **Zwei Musik-Widgets für RoomDeck Music:** Der **Player** zeigt Cover, Titel, Interpret, Fortschritt und die Knöpfe Zurück, Play/Pause, Weiter und Stopp; der **Songtext** zeigt zeitgestempelte Zeilen, hebt die aktuelle Zeile hell, fett und etwas größer hervor, dimmt und blurrt die anderen (Stil „Sanft“, wie Apple Music) oder lässt sie klar (Stil „Klar“, wie Spotify), zentriert die aktive Zeile automatisch, fasst Instrumental-Pausen zu drei pulsierenden Punkten zusammen und lässt sich antippen bzw. mit **OK** zur Zeitmarke springen. Analysiert nach Apple Music, Spotify und OpenTune.
- **Viel mehr Anpassung in Studio:** Karte **Musik-Widgets** mit An/Aus, Breite, Höhe, Deckkraft, Hintergrund (Glas, Dunkel, Transparent), Textfarbe, Akzentfarbe, Ecken, Cover, Fortschritt, Steuerung (Alle / Nur Weiter & Stopp / Keine), Ausrichtung, für den Songtext zusätzlich Schriftgröße (28–72 px), Schriftstil (Sanft/Klar), Songtitel oben und eigene Farben; beide Widgets im Vorschau-Bild mit dem Finger verschiebbar; Vorschau mit Demo-Titel „Mitternachtslicht“; „Musik-Widgets zurücksetzen“. Das Design-JSON (v2) trägt ein neues `music`-Objekt; alte Designs ohne `music` bleiben gültig und zeigen keine Widgets.
- **RoomDeck TV 3.0.0:** Musik-Widgets mit 250-ms-Live-Ticker (Position aus Spielstand + Uhrzeit hochgerechnet), Polling von `/tvnow` im Sekundentakt, Fernbedienbefehle per `/tvnowcmd`, Kopplung über ntfy `RDMUSIC <LAN-Adresse> <Schlüssel>` (Thema `rdtv-<code>`), Zustände „nicht verbunden“, „nichts läuft“, „Songtext wird geladen“, „kein synchroner Songtext“, „Handy nicht erreichbar“; **2D-Fokus** über Kacheln und Player-Knöpfe mit Pfeiltasten, OK aktiviert, Fokus bleibt bei Widget-Neuaufbau erhalten.
- **Zusammen mit RoomDeck Music 1.3.0:** dort stabiler Server-Schlüssel, synchroner Songtext auf Handy und Musik-TV-App sowie die Kopplung zu RoomDeck TV (siehe [RoomDeck Music](music/README.md)).
- RoomDeck Studio 4.0.0 (versionCode 8), RoomDeck TV 3.0.0, RoomDeck 3.0.0 (Inhalt wie 1.3.0, versionCode 5).
- Geprüft: 126 Browser-Prüfungen (Studio mit Musik-Widgets, Ziehen, allen Reglern/Schaltern, Zurücksetzen, Senden; RoomDeck TV mit alten und neuen Designs, echten Widget-Optionen, Junk-Werten, 2D-Fokus, Klick- und OK-Befehlen, Offline/Erholung, echter ntfy-Kopplung, Mock-Handy-Server), Builds signiert (gleicher Signer-SHA-256); auf echtem Handy/TV noch nicht getestet.

**2.0.0** (Studio 3.0.0, RoomDeck TV 2.0.0)
- **Uhr & Datum frei wie auf dem iPad:** in der Live-Vorschau mit dem Finger verschieben, Größe per Regler (Uhr 40–260 %, Datum 50–250 %), „Uhr & Datum zurücksetzen“; Uhr aus zeigt das kleine RoomDeck-Zeichen.
- **Live-Vorschau in Studio:** 16:9-Bild wie auf dem TV – Hintergrund, Abdunkeln, Uhrzeit/Datum live, Kacheln, TV-Code; gesendet wird erst mit „An TV senden“.
- **Viel mehr Einstellungen:** 3 neue Hintergründe (Glut, Blüte, Frost), Textfarbe (Weiß, Warm, Eis, Mint, Rosé, Gold), Sekunden an/aus, Datum „Zahlen“ (24.12.2026), Kachel-Größe Klein/Mittel/Groß, Ausrichtung Links/Mitte, TV-Code ausblendbar.
- **TV-Einstellungen direkt:** Bildmodus, Bildformat, Tools, Einstellungen, Art Mode, Untertitel, Info, Quelle – die Tasten gehen direkt an den TV (Fernbedienungskanal), kein Suchen in anderen Menüs.
- **Apps vom Fernseher laden:** Studio fragt die installierte App-Liste ab (`ed.installedApp.get`) und macht per Tipp Kacheln daraus. Ehrlich: viele neuere Samsung-TVs antworten darauf nicht (nur ältere Tizen-Geräte) – dann kommt ein Hinweis, und du trägst die App-ID von Hand ein.
- **Ehrliche Grenze:** Bildwerte (Helligkeit, Schärfe, Farbe) lassen sich per App nicht als Wert einstellen; Samsung erlaubt nur das Öffnen der Menüs. Dafür bräuchte es das IP-Remote-Protokoll (Port 1515/1516).
- **Vorbilder (Reverse Engineering):** CleanFrame (Tizen-Web-App, App-Liste per `ed.installedApp.get`, vorgerenderte Glas-Assets), Couch TV (Design-JSON mit 1920×1080-Koordinaten, Widgets frei ziehen/skalieren, Vorschau), TizenBrew (Service-Aufbau), samsungtvws (REST 8001 + WebSocket 8001/8002, Tasten, Token), Apps2Samsung (SDB 26101, `.wgt`-Installation). Übernommen: freie Widget-Positionen/-Größen, Live-Vorschau, direkte TV-Menüs, App-Liste.
- RoomDeck Studio 3.0.0 (versionCode 7), RoomDeck TV 2.0.0, RoomDeck 2.0.0 (Inhalt wie 1.3.0).
- Geprüft: 90 Browser-Prüfungen (inkl. Ziehen/Skalieren in der Vorschau, freie TV-Widgets, neue Farben/Größen, TV-Menü-Tasten, App-Liste), JVM-Tests (`ALL OK`), Builds signiert; auf echtem Handy/TV noch nicht getestet.

**1.3.0** (Studio 2.1.0, RoomDeck TV 1.1.0)
- **Mehr Anpassung:** Datum auf dem TV (Aus, Kurz z. B. „Do., 24. Dez.“, Lang z. B. „Donnerstag, 24. Dezember“), Uhrzeit 24 oder 12 Stunden (mit AM/PM) und Hintergrund abdunkeln (Aus, Leicht, Stark). Alles in Studio unter **TV-App**, mit Vorschau-Zeile „Auf dem TV z. B.: …“.
- RoomDeck TV 1.1.0 zeigt die Einstellungen nach „An TV senden“; ältere Designs ohne diese Felder zeigen automatisch das kurze Datum in 24 Stunden.
- RoomDeck Studio 2.1.0 (versionCode 6), RoomDeck TV 1.1.0, RoomDeck 1.3.0 (nur Versionsnummer).
- Geprüft: 64 Browser-Prüfungen (inkl. 12-Stunden-Uhr, kurzes/langes/ausgeblendetes Datum, Abdunkeln), JVM-Tests (`ALL OK`); auf echtem Handy/TV noch nicht getestet.

**1.2.0** (Studio 2.0.0, RoomDeck TV 1.0.0)
- **RoomDeck Studio 2.0.0** ersetzt RoomDeck Bridge (gleiches Paket `de.roomdeck.bridge`, gleicher Schlüssel, Chat-Code und TV-Verknüpfung bleiben): neues Glas-Design, Fernbedienung, Schnellstart, Touchpad & Maus, Chat-Bereich und TV-App-Designer.
- **RoomDeck TV 1.0.0** (Tizen-Widget, `.wgt`): Glas-Startbildschirm mit Uhr, Hintergrund und Kacheln für Apps und HDMI-Eingänge; Fernbedienung mit Pfeilen, OK und Zurück.
- **Design-Sync:** Studio schickt Hintergrund, Uhr, Kacheln und Icons per ntfy.sh + WLAN-Server an die TV-App; die TV-App speichert Design und Bilder lokal.
- **PS5-Kachel:** Studio startet RoomDeck TV und öffnet den gewählten HDMI-Eingang direkt (`tizen.tvwindow`); ohne TV-Code öffnet sich die Quellenliste.
- RoomDeck 1.2.0: nur Versionsnummer, Inhalt wie 1.1.0.
- Geprüft: Protokoll- und LAN-Server-Tests auf der JVM (`ALL OK`), 51 Browser-Prüfungen (Studio + TV mit nachgebildeten Tizen-Schnittstellen, echter ntfy-Sync), APK und WGT gebaut und signiert. Auf echtem Handy/TV noch nicht getestet.


**1.1.0** (Bridge 1.0.3)
- RoomDeck Bridge 1.0.3: Neuer **Maus**-Bereich („Maus öffnen“ auf der Startseite). Er steuert den Samsung-TV direkt vom Handy, **ohne Chat und ohne Internet**: Finger auf dem Touchpad bewegen = Zeiger am TV, Tippen = Klick, zwei Finger rauf/runter = scrollen; dazu Zurück, Home, Lauter/Leiser/Stumm, Power und die Pfeiltasten. Eine echte Maus oder ein Android-TV-Fernbedienungsgerät am Handy wird ebenfalls übersetzt. Die Maus braucht keinen Hintergrunddienst und kein ntfy – nur WLAN zum TV.
- Bridge 1.0.3 sagt beim Chat-Kanal zusätzlich „Ich bin da“ (ntfy-Join), damit der Kanal auch von der iOS-Seite beschickt werden kann.
- RoomDeck Bridge 1.0.2: Der Chat-Kanal läuft jetzt als **offene Live-Verbindung** (ntfy-Stream) statt als Abfrage im Sekundentakt: Befehle kommen in unter einer Sekunde an, und stündlich werden deutlich weniger Anfragen gemacht. Fällt der Stream aus, holt die App Nachrichten weiter per Abfrage. Neustart nach Handy-Neustart oder App-Update startet den Dienst wieder. Eigene Antworten (`RDACK …`) werden nie als Befehl ausgeführt.
- Protokolltest um den Live-Stream erweitert (44 Prüfungen, Mocks).
- Neue App **RoomDeck Bridge** als zweites APK im selben Release: Samsung-TV über WLAN fernbedienen, Befehle aus dem Chat ausführen (Tasten, Apps öffnen, Text tippen, Power, Wake-on-LAN). Kein USB-Kabel, kein Entwicklermodus.
- RoomDeck selbst: nur die Versionsnummer ist neu, der Inhalt ist der von 1.0.9.
- Bridge-Protokoll offline gegen Mock-Server getestet, Oberfläche im Browser geprüft; auf echtem Handy/TV noch nicht getestet. Details: [docs/BRIDGE.md](docs/BRIDGE.md).

**1.0.9**
- WebView beachtet jetzt das Viewport-Meta der Seite (`setUseWideViewPort(true)`): gleiche Layoutbreite und Skalierung auf jedem Gerät.
- Bedienbarkeit nach einer heuristischen UX-Prüfung verbessert: Schritt-Punkte in zwei Reihen mit 44 px Höhe, Fußleisten-Links 44 px hoch, besserer Kontrast für inaktive Tabs (6,05:1 statt 4,44:1), Kicker-Zeile und Kopf-Chip größer/klarer.
- Screenshots in der README auf Version 1.0.9 aktualisiert.

**1.0.8**
- RoomDeck meldet sich bei Android 13+ für die aktuelle Zurück-Schnittstelle mit vorausschauender Zurück-Geste an (`enableOnBackInvokedCallback`). Zurück schließt weiter zuerst Dialoge und wechselt sonst zu „Design“.

**1.0.7**
- Klarere Meldung, wenn Apps2Samsung den Couch-TV-Link nicht annimmt und auch nicht geöffnet werden kann (der WGT-Link ist dann kopiert).
- Neue [Prüfung & Testliste](docs/PRUEFUNG.md): was automatisch getestet wurde, was nicht – und eine kurze Checkliste für den ersten Lauf auf dem Handy.

**1.0.6**
- Wer beim Einrichten war, landet beim nächsten Start der App wieder in der Einrichtung – an dem Schritt, an dem er aufgehört hat. Wer auf „Design“, „Fernbedienung“ oder „Info“ war, startet wie gewohnt auf „Design“.
- Neue und aktualisierte Screenshots in der README (Hilfe, Abschluss-Dialog).

**1.0.5**
- Abschluss-Dialog: Sind alle 10 Schritte erledigt (in beliebiger Reihenfolge), erscheint „Alles erledigt“ mit zwei Wegen – „Design ansehen“ oder „Hilfe öffnen“.

**1.0.4**
- Robust gegen WebView-Abstürze: Stirbt der WebView-Prozess (z. B. bei wenig Speicher), baut RoomDeck die Oberfläche automatisch neu auf, statt mit einem weißen Bild stehen zu bleiben.
- Lässt sich die lokale Seite nicht lesen, erscheint eine einfache Seite mit „Neu laden“ statt einer leeren Ansicht.
- Systemeinstellung „Bewegung reduzieren“ wird beachtet (Animationen und Übergänge aus).

**1.0.3**
- Zwei Schnellverknüpfungen: App-Symbol lange drücken → „Einrichten“ oder „Design“ öffnet die App direkt im richtigen Tab.
- Die Downloadanzeige des Apps2Samsung-Helfers zeigt jetzt auch Megabyte (z. B. „12,5 MB von 38,8 MB“).
- Nimmt Apps2Samsung den Couch-TV-Link nicht an, öffnet RoomDeck die Helfer-App und kopiert den WGT-Link für „Quelle hinzufügen“.
- Intern aufgeräumt: ungenutzte Bridge-Methode und Parameter entfernt.

**1.0.2**
- Schritt 10 neu geschrieben: Design ohne PC über das Couch-TV-Studio senden (Code am TV unter „Get a design“ oder TV mit dem Konto verknüpfen) – so steht es in der aktuellen Couch-TV-Doku.
- Schritt 5 und 7 präzisiert (TV aus dem Standby wecken, „Power On with Mobile“, Samsung-Seite „Signed in“).
- Neue Hilfe „Hilfe & Fehlersuche“ in der Einrichtung mit den häufigsten Problemen und Lösungen.
- „Bildschirm anlassen“ hält das Display an, solange du die Schritte am TV abarbeitest.
- „Fortschritt zurücksetzen“ fragt jetzt einmal nach, bevor es löscht.

**1.0.1**
- Android 13+: Zurück-Geste und Zurück-Taste nutzen die aktuelle Android-Schnittstelle.
- Nach dem Erlauben von „Unbekannte Apps installieren“ öffnet sich der Installer von selbst.
- Helfer-Download räumt unvollständige Dateien auf und erklärt Netzwerkfehler verständlich.
- Die WebView lädt keine fremden Inhalte mehr (vollständig offline) und folgt nur HTTPS-Weiterleitungen.
- Der Tastaturfokus bleibt in Dialogen und im Vollbild; der Vollbild-Hinweis passt sich beim Drehen an.

**1.0.0**
- Erste Version: Design-Vorschau „Gamers Room“, 10 Schritte für Samsung, Apps2Samsung-Helfer, Design-Export.

---

## Technik

RoomDeck ist eine einzelne Android-Activity ohne Gradle und ohne Fremdbibliotheken. Die Oberfläche ist eine Vanilla-JS-SPA, die die Android-WebView über einen lokalen Asset-Server unter `https://appassets.androidplatform.net/assets/…` lädt. Die gesamte App ist etwa 482 KB groß.

**Native Brücke (`window.RoomDeckNative`)**

| Funktion | Aufgabe |
|---|---|
| `getNetworkInfo()` | Liefert WLAN-IP, Verbindungstyp und Hinweise (über `ConnectivityManager` mit Schnittstellen-Fallback). |
| `copyText(text)` | Kopiert Text in die Zwischenablage. |
| `openUrl(url)` | Öffnet http/https-Links im Browser des Handys. |
| `isHelperInstalled()` / `openHelper()` | Prüft bzw. öffnet `nl.madebypatrick.apps2samsung`. |
| `openApps2SamsungSource()` | Öffnet `apps2samsung://source?url=<couch-tv-samsung.wgt>`. |
| `downloadHelper()` | Lädt die Apps2Samsung-APK v3.3.3-beta, prüft SHA-256, speichert sie app-privat und öffnet den Installer. Fehlt die Berechtigung „Unbekannte Apps installieren“, öffnet sich nach dem Erlauben automatisch der Installer. Meldet Fortschritt über `window.onNativeEvent`. |
| `saveDesign(json, name)` | Speichert die Design-Datei unter `Downloads/RoomDeck/` (Android 10+) bzw. im App-Download-Ordner. |
| `shareDesign(json, name, title)` | Teilt die Datei über den Android-Teilen-Dialog (read-only `content://`-Freigabe). |
| `vibrate(ms)` / `getAppInfo()` | Kurzes haptisches Feedback und App-Infos. |
| `setKeepScreenOn(on)` | Hält den Bildschirm an (`FLAG_KEEP_SCREEN_ON`), solange RoomDeck offen ist. |

**Berechtigungen:** `INTERNET`, `ACCESS_NETWORK_STATE`, `VIBRATE`, `REQUEST_INSTALL_PACKAGES` (nur für den Apps2Samsung-Installer). Kein Speicherzugriff, kein Standort, keine Konten, keine Analyse.

**Exportformat:** Das Design wird als bare Couch-TV-Design-JSON v1 erzeugt und besteht die Formatprüfung des öffentlichen Couch-TV-Konverters (`POST /api/publish`, `op:"convert"`): HTTP 200, „It passes every couch-tv check.“, `unmapped: []`, `dropped: []` – geprüft mit allen vier Akzentfarben (Limette, Cyan, Amber, Pink).

<details>
<summary><b>Selbst bauen (ohne Gradle)</b></summary>

Voraussetzungen: JDK 17, Android SDK mit Plattform `android-35` und Build-Tools `35.0.0` (`aapt2`, `d8`, `zipalign`, `apksigner`).

```bash
export JAVA_HOME=/pfad/zu/jdk17
export ANDROID_HOME=/pfad/zu/android-sdk
VERSION_NAME=3.1.2 VERSION_CODE=13 bash scripts/build-apk.sh
# ergibt dist/RoomDeck-3.1.2.apk (signiert, geprüft)
python3 -m pip install pillow && python3 scripts/make-icons.py   # Glas-Icons (TV + Studio)
VERSION_NAME=4.2.0 VERSION_CODE=10 bash scripts/build-bridge-apk.sh
# ergibt dist/RoomDeck-Studio-4.2.0.apk
bash scripts/build-tv-wgt.sh
# ergibt dist/RoomDeck-TV-3.1.2.wgt
```

Der Build kompiliert die Ressourcen mit `aapt2`, übersetzt die Java-Quellen mit `javac`, erzeugt `classes.dex` mit `d8`, richtet das APK mit `zipalign` aus und signiert es mit `apksigner`. Ohne `ROOMDECK_KEYSTORE` legt das Skript einmalig `signing/roomdeck.keystore` an (Passwort `roomdeck`, nur für lokale Tests – nicht ins Repository legen).

Der GitHub-Workflow [`.github/workflows/release.yml`](.github/workflows/release.yml) baut bei Tags `v*` und per Hand. Optional signiert er mit den Repository-Secrets `ROOMDECK_KEYSTORE_BASE64` (Keystore als Base64) und `ROOMDECK_KEYSTORE_PASS`; ohne Secrets erzeugt der Runner einen einmaligen Schlüssel.

</details>

**Projektbaum**

```text
roomdeck/
├── app/src/main/
│   ├── AndroidManifest.xml
│   ├── java/de/roomdeck/app/
│   │   ├── MainActivity.java      WebView, Asset-Server, JS-Brücke, Helfer-Download
│   │   └── ExportProvider.java    read-only content://-Freigabe für Export & Helfer
│   ├── assets/www/
│   │   ├── index.html
│   │   ├── css/app.css            App-UI + TV-Design (1920 × 1080)
│   │   ├── js/app.js              Router, Vorschau, Schritte, Export, Sheets
│   │   ├── fonts/                 Nunito & Inter (SIL OFL 1.1)
│   │   └── img/                   drei eigene Szenenbilder
│   └── res/                       Icons, Theme, Farben
├── bridge/src/main/               RoomDeck Studio (Java + Glas-Weboberfläche in assets/www)
├── tv/                            RoomDeck TV (Tizen-Widget: config.xml, index.html, css, js, icon)
├── scripts/build-apk.sh           Build ohne Gradle
├── scripts/build-bridge-apk.sh    Build RoomDeck Studio
├── scripts/build-tv-wgt.sh        Build RoomDeck TV (.wgt)
├── scripts/make-icons.py          Glas-Icons für Studio und TV
├── docs/                          Banner, Screenshots, Icon, Reverse-Engineering-Bericht
├── .github/workflows/release.yml  APK-Build auf GitHub
├── LICENSE                        MIT (eigener Code)
└── THIRD_PARTY_NOTICES.md
```

Der vollständige Reverse-Engineering-Bericht mit Belegen, Messwerten und Grenzen steht in [docs/REVERSE_ENGINEERING.md](docs/REVERSE_ENGINEERING.md).

---

## Update der Studio-App (ab 5.4.0)

RoomDeck Studio sucht beim Start und über die Karte **App-Update** (Start-Tab) nach einer neuen Version. Gefunden wird sie über das neueste GitHub-Release von `zzu6404-crypto/roomdeck` (Asset `RoomDeck-Studio-<version>.apk`, z. B. `RoomDeck-Studio-5.4.0.apk`). Ist die Version neuer als die installierte, erscheint oben: **„Update verfügbar – Version X ist da. Willst du updaten?“** Mit **Jetzt updaten** lädt die App die APK und öffnet den Android-Installer (beim ersten Mal „Unbekannte Apps installieren“ für Studio erlauben und danach im Balken auf **Weiter** tippen). **Später** blendet den Hinweis aus.

**Neues Update veröffentlichen** (in dieser Reihenfolge):

1. Version auf drei Stellen anheben: `scripts/build-bridge-apk.sh` (`VERSION_NAME`, `VERSION_CODE`), `bridge/src/main/assets/www/index.html` (`#ver` und `#updPill`), `bridge/src/main/assets/www/js/app.js` (Kopfzeile und `version:` in der Demo).
2. `bash scripts/build-bridge-apk.sh` → `dist/RoomDeck-Studio-<version>.apk`.
3. APK als Asset mit dem Namen `RoomDeck-Studio-<version>.apk` an ein **neues** GitHub-Release hängen (Tag z. B. `v5.4.0`, „Latest“). Mit Token: `GH_TOKEN=... bash scripts/release-studio.sh`, sonst per Weboberfläche unter Releases → „Draft a new release“ → Datei anhängen.

Wichtig: Die APK muss mit demselben Schlüssel signiert sein wie die installierte App (`signing/roomdeck.keystore`, lokal im Build), sonst verweigert Android die Installation über die alte Version. Die App prüft nur das neueste Release; ein älteres Release wird ignoriert.

---

## Hinweis

**Ehrliche Grenzen**

- **Kein Gerätetest:** Die APK wurde gebaut, signiert und statisch geprüft (Manifest, Badging, DEX-Klassen, Assets, Signatur). Die Oberfläche wurde im Browser und mit einer nachgebildeten Native-Brücke getestet. Auf einem echten Android-Handy lief die App ebenso wenig wie auf einem echten Samsung-TV. Der Installer-Dialog, der Apps2Samsung-Download und der Samsung-Anmeldefluss sind daher ungeprüft.
- **Musik-Widgets nur mit Mocks getestet:** Player und Songtext auf RoomDeck TV (auch „Größter Bereich“, freie Größe, das Ausblenden ohne Musik, das Vergrößern zum Glas-Panel mit Blur und der Uhren-Ausgleich für den Songtext) liefen in Headless-Chromium gegen einen nachgebauten Handy-Server (`/tvnow`, `/tvnowcmd`), die Kopplung über echtes ntfy. Auf einem echten Tizen-Fernseher mit RoomDeck Music 1.4.0 ist das noch nicht ausprobiert; die Widgets brauchen die laufende Handy-App (bei Musik auch im Hintergrund) im gleichen WLAN und einen Titel, für den YouTube Music zeitgestempelte Zeilen liefert. Ob Tizen 2.4 die Blur-Filter auf 1920 × 1080 flüssig zeichnet, ist offen.
- **Hintergrund-Wiedergabe nur gebaut, nicht am Handy gelaufen:** Der Vordergrunddienst von RoomDeck Music 1.4.2 (Benachrichtigung, MediaSession, Aufweck-Sperre, WLAN-Sperre) ist kompiliert und statisch geprüft; die DEX-Datei enthält keine Audio-Fokus-Aufrufe mehr. Ob die Wiedergabe bei ausgeschaltetem Bildschirm auf deinem Handy wirklich weiterläuft, kann nur dein Gerät zeigen.
- **Fehler 118: Ursache recherchiert, Gerätetest steht aus:** Die Paket-ID-Länge (genau 10 Zeichen) ist durch Tizen-Doku, Apps2Samsung-Quellcode und dein Protokoll belegt; die Root-CA-Lage (Tizen-Zertifikat statt Samsung) durch Samsung-Aussagen und einen 2017er-Testfall. Ob `RoomDeck-TV-3.1.2.wgt` und `RoomDeck-Music-TV-1.4.2.wgt` mit „Tizen certificate“ auf deinem UE55M6399 durchlaufen, kann ich hier nicht testen. Die Einzelheiten und Quellen stehen in [docs/FEHLER-118.md](docs/FEHLER-118.md); die TV-Oberflächen wurden nur in Chromium geprüft, nicht auf dem Fernseher selbst.
- **Apps2Samsung nötig:** Ohne PC übernimmt die Helfer-App die TV-Installation. RoomDeck kann Couch TV nicht direkt auf den TV bringen.
- **Kein Autostart bei jedem Einschalten:** Ohne Computer zu Hause funktioniert nur Samsungs „Autorun Last App“. Die Home-Taste bleibt Samsungs Home-Taste.
- **Fernbedienung nur Vorschau:** Sie sendet keine Tasten an den TV.
- **Design-Vorschau ist eine Nachbildung:** Die Kacheln starten keine Apps oder Streams; die Szenenbilder sind eigene Motive, keine Originalbilder.
- **Fremde Dienste:** Apps2Samsung (GPL-3.0), Couch TV (MIT) und Couch-TV-Studio sind Angebote Dritter. Für sie gelten deren Bedingungen; RoomDeck lädt Apps2Samsung von GitHub und öffnet Couch-TV-Links nur.

**Rechtliches:** RoomDeck ist ein unabhängiges Projekt und steht in keiner Verbindung zu Couch TV, Samsung, Microsoft, NVIDIA, Valve, Twitch, YouTube, Crunchyroll, Netflix, Spotify oder Stremio. „Gamers Room“ wurde von Joshua Seage für Couch TV Studio erstellt und ist dort kostenlos; RoomDeck bildet das Design nach und erzeugt eine dazu kompatible Designdatei. Eigener Code und eigene Grafiken stehen unter der [MIT-Lizenz](LICENSE); Details zu Drittinhalten in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
