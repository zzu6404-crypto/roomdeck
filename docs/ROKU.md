# RoomDeck TV für Roku TV (TCL Roku TV, Zimmer „Lounge“)

Stand: 25.12.2026. RoomDeck TV 3.4.0, RoomDeck 4.3.0.

RoomDeck TV gibt es jetzt auch als **eigene Roku-App** („Kanal“): dasselbe Zimmer-Bild wie auf dem Samsung – Hintergrund-Verlauf, Uhr, Datum, Kacheln mit Icons, Hinweiszeile –, aber nativ in BrightScript/SceneGraph gebaut. Der Tizen-Code (HTML/JS) läuft auf einem Roku nicht.

## Installieren (Entwicklermodus, einmalig)

Ein nicht zertifizierter Kanal lässt sich auf einem Roku nur über den Entwicklermodus installieren. Der Modus bleibt an; der Kanal erscheint danach auf der Roku-Startseite wie jede andere App.

1. Roku-Startseite öffnen und die Fernbedienung drücken: **Start, Start, Start, Hoch, Hoch, Rechts, Links, Rechts, Links, Rechts**.
2. **Developer Settings** → **Enable installer and restart** → OK.
3. Nach dem Neustart das Passwort setzen und sich merken (das ist **nicht** das Roku-Konto-Passwort).
4. Im Browser auf einem Handy/PC im selben WLAN: `http://<Roku-IP>` öffnen (die IP zeigt der Roku unter Einstellungen → Netzwerk → Verbindung → IP-Adresse). Benutzer **`rokudev`**, das eben gesetzte Passwort.
5. **Development Application Installer** → **Upload** → `RoomDeck-TV-Roku-3.4.0.zip` wählen → **Install**.

Ein Roku erlaubt immer nur **einen** selbst installierten (Entwickler-)Kanal; eine neue Version wird genauso hochgeladen und ersetzt die alte.

## Bedienung

| Taste | Wirkung |
|---|---|
| Links / Rechts | Kachel wechselt (die Kachel mit Fokus ist heller) |
| OK | Hinweis unter den Kacheln, wie die Kachel auf dem Roku zu erreichen ist |
| Zurück | zurück zur Roku-Startseite |

## Was der Roku nicht kann (Grenzen der Plattform)

- **Keine App startet eine andere App.** OK auf einer App-Kachel (YouTube, Netflix …) zeigt nur den Weg: *Start → Apps → YouTube*. Die Kacheln sind ein Startbildschirm im Startbildschirm, keine Verknüpfung.
- **HDMI-Eingänge sind nicht schaltbar.** OK auf „PS5“ zeigt: *Eingänge-Taste der Roku-Fernbedienung*.
- **Kein Web-Bild, kein Netz, keine Zugangsdaten.** Der Kanal lädt nichts nach; alles steckt im Zip (kein `roHtmlWidget`).
- **Kein Starten beim Einschalten, kein „automatisch öffnen“.** Es ist ein Kanal auf der Startseite; er wird angetippt.
- **Design nur aus `room.json`**: kein Abgleich mit RoomDeck Studio (kein WebSocket). Ein neues Design/Kacheln = `roomdeck/roku/room/room.json` bearbeiten und mit `scripts/build-roku.sh` neu bauen.

## Zimmer „Lounge“ anpassen

`roomdeck/roku/room/room.json` (Vorlage: `room.example.json`):

- `design.bg`: Hintergrund-Vorlage (`preset:aurora`, `preset:midnight`, `preset:sunset`, `preset:ocean`, …). Die Farben stehen unter `backgrounds`.
- `design.time` (`24`/`12`), `design.seconds` (`on`/`off`), `design.date` (`short`/`long`/`num`/`off`), `design.ink` (`white`/`warm`/`ice`/`mint`/`rose`/`gold`).
- `design.tiles`: je Kachel `label`, `kind` (`app` oder `hdmi`), `icon` (`preset:youtube`, `preset:netflix`, … oder leer; HDMI-Kacheln bekommen das Controller-Icon).
- `hint`: die Zeile unten.

Bauen:

```bash
bash roomdeck/scripts/build-roku.sh
# → roomdeck/dist/RoomDeck-TV-Roku-3.4.0.zip
```

Mit `--apps-from <Roku-IP>` fragt das Skript den Roku über seine Steuer-Schnittstelle (Port 8060, `query/apps`) und merkt die Liste der installierten Kanäle in `room.json` unter `apps` (nur zur Übersicht; die Kacheln bleiben von Hand gepflegt). Antwortet der Roku nicht (aus, anderes Netz, „Steuerung durch Apps“ eingeschränkt), baut das Skript ohne Liste.

Neue Icon-Bilder: `scripts/build-roku.sh` erzeugt die PNGs (`roku/images/bg-blobs.png`, `rd-logo.png`, `images/icons/*.png`) ohne Zusatzpakete mit.

## Was geprüft ist und was nicht

Geprüft in der Sandbox:

- `node scratch/roku-check.js` → **45 passed, 0 failed**: Zip-Inhalt (manifest im Wurzelverzeichnis, alle Dateien, jedes Poster-Bild als echtes PNG in der erwarteten Größe, 4-MB-Grenze), Manifest 3.4.0 / fhd / SceneGraph 1.2, `room.json` (Lounge, Kacheln, Hintergrund, Hinweis), Namens-Liste der Icons.
- Simulator **brs-engine 2.7.3** (SceneGraph-Worker): Start zeigt Uhr (`hh:mm`), Datum (`Freitag, 25. Dezember`), 3 Kacheln, Icons `youtube`, `netflix`, `game`, Hinweiszeile; Fernbedienung über die ECP-Schnittstelle des Simulators (dieselben `keypress/…`-Befehle wie bei einem echten Roku): Rechts, Rechts, OK → Fokus auf PS5 und HDMI-Hinweis; Links ×3 → Fokus bleibt bei YouTube, OK → „Start > Apps > YouTube“; Zurück schließt die Szene.

**Nicht geprüft:** kein echtes TCL-Roku-TV hier. Ob Schriftgrößen, Glas-Optik, Icons und Bildschirmaufbau auf dem Gerät so aussehen wie gedacht, und ob die ECP-Tasten auf dem Gerät dieselben Namen senden wie im Simulator (`OK`), zeigt erst das Gerät. Der Simulator zeigt nur den Log-Inhalt, er zeichnet keine Pixel aus; die Icons wurden als PNG-Datei angesehen.
