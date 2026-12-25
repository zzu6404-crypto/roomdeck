# Vorbilder: Reverse Engineering der Top 5 (Release 2.0.0)

Stand: 24.12.2026. Kurze Auswertung der fünf Projekte, die so ähnlich arbeiten wie RoomDeck Studio + RoomDeck TV – und was davon in 2.0.0 übernommen wurde.

## 1. CleanFrame (`nthnclrk/CleanFrame`)

- Tizen-Web-App für Samsung-TVs: eigener Startbildschirm mit Foto-Hintergrund, Uhr oben links und einer Glas-Kachelreihe.
- Bewusst altes JavaScript (ES5), damit auch ältere Tizen-WebViews es ausführen; Glas-Optik über vorgerenderte Assets und halbtransparente Verläufe statt `backdrop-filter`.
- **App-Liste:** fragt den TV über den Fernbedienungskanal nach den installierten Apps (`ed.installedApp.get`); ältere Tizen-Geräte antworten mit `appId`, `name` und internen Icon-Pfaden, neuere oft gar nicht.
- Apps starten über `tizen.application.launch(appId)`.
- **Übernommen:** ES5-Aufbau der TV-App, Glas aus Verläufen, App-Liste („Apps vom Fernseher“) und Start über `tizen.application.launch`.

## 2. Couch TV (`Seagey/couch-tv`)

- Design-JSON mit festen 1920×1080-Koordinaten; Widgets (Uhr, Datum, Kacheln, Wetter …) haben Position und Größe und werden im Editor frei gezogen und skaliert.
- Editor mit Live-Vorschau; das fertige Design wird an den TV geschickt und dort bestätigt/gespeichert.
- **Übernommen:** Designformat mit freien Koordinaten und Skalierung (`clockX/Y/Scale`, `dateX/Y/Scale`), Live-Vorschau im Studio, Ziehen mit dem Finger, „An TV senden“ als bewusster letzter Schritt.

## 3. TizenBrew (`reisxd/TizenBrew`)

- Modulare Service-/Host-Struktur für Tizen: Widgets/Apps werden von einem Host geladen und aktualisiert; klare Trennung von Widget (`config.xml`, Web-App) und Dienst.
- **Übernommen:** schlanke, abhängigkeitsfreie Widget-Struktur (nur `config.xml`, HTML, CSS, ES5-JS); die Service-Module von TizenBrew werden nicht gebraucht, weil RoomDeck TV nur ein Startbildschirm ist. Der Hintergrunddienst bleibt in der Android-App (Studio).

## 4. samsungtvws (`xchwarze/samsung-tv-ws-api`)

- Python-Bibliothek für Samsung-TVs (Tizen): REST auf `http://TV:8001/api/v2/` (Geräteinfo, PowerState), App-Start per `POST /api/v2/applications/<id>`, Fernbedienung per WebSocket `wss://TV:8002/api/v2/channels/samsung.remote.control` (ältere Geräte Port 8001) mit Token, der beim ersten Verbinden am TV bestätigt wird.
- Tasten sind `KEY_*`-Namen; vorhanden sind u. a. `KEY_PMODE` (Bildmodus), `KEY_PICTURE_SIZE` (Bildformat), `KEY_TOOLS`, `KEY_MENU`, `KEY_INFO`, `KEY_AMBIENT` (Art Mode), `KEY_CAPTION` (Untertitel), `KEY_SOURCE`, `KEY_CH_LIST`. `KEY_SETTINGS` und `KEY_PICTURE_MODE` gibt es **nicht**.
- App-Liste per `ed.installedApp.get` über denselben WebSocket-Kanal (nur ältere Tizen-Versionen ≤ 4 zuverlässig); ein REST-Endpunkt für sichtbare Apps existiert nicht.
- **Übernommen:** RoomDeck Bridge/Studio nutzt diesen Kanal bereits seit 1.0.3 (eigenes `TvLink`/`TvProtocol`). Neu in 2.0.0: Tasten-Aliase `pmode`, `psize`, `ambient`, `caption` und die App-Liste (`TvApps.java`, Task `local:tvapps`).
- **Nicht eingebaut:** direkte Bildwerte (Helligkeit, Schärfe, Farbe …). Die gehen nur über Samsungs IP-Remote-Protokoll (TLS auf Port 1515/1516 mit Token, am TV „IP Remote“ erlauben) oder den MobileBFF-Kanal (`com.samsung.tv.mobilebff`, nur neuere Geräte ab etwa 2024). Der normale Fernbedienungskanal erlaubt nur das Öffnen der Menüs.

## 5. Apps2Samsung (`nl.madebypatrick.apps2samsung`)

- Installiert Tizen-Widgets (`.wgt`) ohne PC über SDB (Port 26101) und signiert sie dabei.
- **Übernommen:** unverändert der Installationsweg für `RoomDeck-TV-2.0.0.wgt` („Install a file…“ in Apps2Samsung); RoomDeck selbst installiert keine Tizen-Apps.

## 6. Eigener Fernseher UE55M6399 (T-KTS) und Apps2Samsung 118 (Release 3.1.1, korrigiert in 3.1.2)

- **Gerät:** UE55M6399, 55" Full HD Curved (1920 × 1080), Baujahr 2017, Firmware `T-KTSDEUC-1410.1`, Sub-Micom `T-KTSINTV-1003`, e-Manual `KTSDVBEUL-3.17.0`, Netflix ESN `SSTV-KTS1-…`. Die Firmware-Familie `T-KTSD` gehört zur T-KTS-Platine (KantS; Quellen: `elephantlover2/tizen-kts-research`, `bugficks/msddecrypt`-Schlüsseltabelle).
- **Engine:** 2017er Samsung-TVs laufen laut Samsungs Web-Engine-Tabelle auf Tizen 3.0 mit Chromium M47 (2016: Tizen 2.4 / WebKit r152340; 2018: Tizen 4.0 / M56). M47 kann ES5, aber keine CSS-Variablen (ab Chrome 49), kein Flex-`gap` (ab Chrome 84), kein Grid (ab Chrome 57) und kein `backdrop-filter`.
- **Apps2Samsung 118 (korrigiert in 3.1.2, siehe [FEHLER-118.md](FEHLER-118.md)):** Der Rename-Pfad (`PackageIdRewriter.RandomizeAsync`) erzeugte `ZO5f4f49b34C2ecR` (aus `roomdeckmusictv3`, 16 Zeichen) und `PoKa1ridstO` (aus `roomdecktv3`, 11 Zeichen) – mit **derselben Länge** wie die ungültige Ausgangs-ID. Tizen-TV-Paket-IDs brauchen genau 10 alphanumerische Zeichen; deshalb lehnte der TV jedes Paket nach `install start` in ~0,4 s mit nacktem `failed[118]` ab (ohne `installing[…]`).
- **Folge für die Builds:** TV-JavaScript bleibt ES5; `music/scripts/tv-css.py` übersetzt die CSS-Variablen der Musik-App in statisches CSS; RoomDeck TV verzichtet weiterhin ganz darauf.

## Ergebnis für 2.0.0

| Vorbild | Idee | In RoomDeck 2.0.0 |
|---|---|---|
| CleanFrame | ES5-Tizen-App, App-Liste | TV-App bleibt ES5; „Apps vom Fernseher laden“ |
| Couch TV | freie Widgets, Vorschau | Uhr/Datum frei verschieben und skalieren, Live-Vorschau |
| TizenBrew | Widget-Struktur | schlankes `.wgt`, Dienst in Studio |
| samsungtvws | WS/REST-Protokoll, Tasten | neue Tastennamen, `ed.installedApp.get` |
| Apps2Samsung | `.wgt`-Installation | bleibt der Installationsweg |

## Nachtrag 3.0.0: Musik-Widgets und synchroner Songtext

Stand: 24.12.2026. Fuer Release 3.0.0 wurden zusaetzlich die Songtext-Darstellung von Apple Music und Spotify und die timed-lyrics-Quelle von OpenTune angesehen.

- **Apple Music:** aktuelle Zeile gross, hell und fett, Nachbarzeilen gedimmt und leicht unscharf; Liste zentriert die aktive Zeile, Instrumental-Pausen als Punkte. Uebernommen als Songtext-Stil `soft` (Sanft).
- **Spotify:** aktuelle Zeile weiss/fett, Nachbarzeilen grau und klar (kein Blur), ebenfalls zentriert. Uebernommen als Stil `clear` (Klar).
- **OpenTune:** holt zeitgestempelte Zeilen ueber den `ANDROID_MUSIC`-Client von YouTube Music (`next` → `MPLYt...`-Browse-ID → `timedLyricsModel.lyricsData.timedLyricsData[]`), Klartext-Fallback ueber `WEB_REMIX`. Uebernommen in RoomDeck Music 1.3.0 (`core.js`), kein zusaetzlicher Songtext-Dienst.

RoomDeck TV 3.0.0 / Studio 4.0.0 setzen zusaetzlich das RoomDeck-eigene Player-/Songtext-Widget um (Player mit Zurueck/Play-Pause/Weiter/Stopp, Songtext mit aktiver Zeile), frei platzierbar und im Design-JSON `music` einstellbar.


## Nachtrag 3.0.1: Robuster Songtext-Sync und Widget-Größen

Stand: 24.12.2026. Kein neues Vorbild; die Korrekturen folgen dem üblichen Player-Verhalten:

- **Songtext-Sync:** Player-Anzeigen rechnen die Position aus der zuletzt empfangenen Meldung und der lokal vergangenen Zeit hoch, nicht aus der Uhr des Absenders. RoomDeck TV schätzt zusätzlich den Versatz Handy-Uhr↔TV-Uhr (bester Messwert, alle 60 s erneuert) – so bleibt die aktive Zeile auch bei falsch gehender TV-Uhr richtig.
- **Widget-Größen und Hauptbereich:** Wie bei Widgets auf Smartphones wählbar, welcher Bereich dominiert (Kopf mit Cover/Titel, Steuerung oder Fortschritt) und wie groß das Widget ist; Größe per Ziehen an der Ecke oder Regler.
- **Systemleisten:** Android 15 zeichnet Apps randlos (Edge-to-Edge); Inhalte müssen zwischen Status- und Navigationsleiste liegen (Insets). RoomDeck Studio machte das schon, RoomDeck Music 1.3.1 zieht nach.


## Nachtrag 3.0.2: Uhr-Form, ein Uhr-Datum-Block, große Kacheln

Stand: 25.12.2026. Kein neues Vorbild; bekannte Muster:

- **Uhr streckbar und mit dem Datum als ein Block:** Wie bei Widgets auf Smartphones lässt sich die Uhr in der Breite ziehen (länglich) und mit dem Datum zu einer Einheit verbinden, bei der der Abstand proportional bleibt (iOS-Sperrbildschirm: Uhr oben, Datum direkt darunter, zusammen zentriert).
- **Eine große App-Kachel pro Bild, mit Pfeilen weiterblättern:** Wie auf Apple TV (tvOS) und Android TV: Der Fokus wandert, die Reihe schiebt sich mit.
- **Installationsfehler 118:** Apps2Samsung beschreibt `[118]` als Paket-ID-/Konfigurationskonflikt; Samsung nennt u. a. Speicher, Zertifikat, Manifest und eingeschränkte Rechte. Deshalb: kleingeschriebene Paket-ID und nur öffentliche Rechte.

## Nachtrag 3.1.0: Hintergrund-Wiedergabe, Songtext als Glas-Panel

Stand: 25.12.2026. Kein neues Vorbild; bekannte Muster:

- **Musik-App im Hintergrund:** Wie bei Spotify/Apple Music läuft die Wiedergabe in einem Vordergrunddienst mit Benachrichtigung und MediaSession weiter, wenn die App verlassen wird oder der Bildschirm ausgeht.
- **Songtext groß wie ein Video (YouTube):** Ein Tipp/OK auf das Widget vergrößert es fast auf den ganzen Bildschirm; der Inhalt dahinter bleibt unscharf sichtbar (Glas).
- **Fehler 118 / Tizen 2.4:** Ältere Tizen-Fernseher (2.4) lehnen WGTs mit SHA-512-Signatur ab; Apps2Samsung v3.3.1 signierte bei neuer Paket-ID mit SHA-512, v3.3.3-beta wieder mit SHA-256. Für den UE55M6399 (Tizen 3.0) war das nicht die Ursache – dort waren die Paket-IDs mit 11/16 Zeichen zu lang, und neu ausgestellte Samsung-Zertifikate scheitern an der neuen Root-CA (Tizen-Zertifikat nutzen).

## Nachtrag 3.1.2: Fehler 118 – Ursache gefunden

Stand: 25.12.2026. Details in [FEHLER-118.md](FEHLER-118.md).

- **Paket-ID-Länge:** Tizen-TV-Paket-IDs bestehen aus genau 10 alphanumerischen Zeichen. `roomdecktv3` (11) und `roomdeckmusictv3` (16) waren ungültig; der UE55M6399 lehnte sie nach `install start` in ~0,4 s mit nacktem `install failed[118]` ab (keine `installing[…]`-Zeilen). Apps2Samsung vergab Zufalls-IDs mit derselben Länge (`PackageIdRewriter.RandomizeAsync` → `RandomId(oldPackageId.Length)`), deshalb blieb jede Wiederholung ungültig.
- **Korrektur:** Die SHA-512-/Issue-#1143-Erklärung aus 3.1.0/3.1.1 ist für Tizen 3.0 nicht die Ursache; die SHA-512-Beobachtung aus `install-118.md` gilt für Tizen 2.3/2.4 (2015/16er-Sets).
- **Zertifikate:** 2017er-Sets vertrauen der alten Root-CA; neue Samsung-Zertifikate (Root seit 2025) scheitern (Samsung/Tizen.Issues #92). Die alte Tizen-CA (Apps2Samsung „Tizen certificate“) gilt bis 01.01.2027 und funktioniert auf einem 2017er-Tizen-3.0-Set (free-my-tv #597).
- **Neue IDs:** `roomdecktv` / `roomdecktv.home` (RoomDeck TV 3.1.2), `roomdeckmt` / `roomdeckmt.home` (RoomDeck Music TV 1.4.2).
