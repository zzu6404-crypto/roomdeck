# Prüfung & Testliste

Stand: Version 4.2.0 (25.12.2026), RoomDeck Studio 5.2.0, RoomDeck TV 3.3.0, RoomDeck Music 1.5.2 (Music TV 1.5.2), RoomDeck 4.1.1. Diese Datei sagt ehrlich, was geprüft wurde – und was nicht.

### ArchiveTune-Verknüpfung: RoomDeck TV 3.3.0 & Studio 5.2.0 (Release 4.2.0)

| Bereich | Prüfung | Ergebnis |
|---|---|---|
| ArchiveTune-Kachel | `node scratch/at-check.js` (Headless-Chromium; Studio-Demo-Brücke; RoomDeck TV mit nachgebautem Sitzungs-WebSocket über `routeWebSocket` und LRCLIB-Attrappe; Nachrichtenformat aus ArchiveTune v16.1.0, `TogetherServer.kt`/`TogetherClient.kt`) | **30 passed, 0 failed**: Studio hat + ArchiveTune, Link-Feld nur für ArchiveTune-Kacheln, leerer/ungültiger Link wird abgelehnt, gültiger Link landet als `{kind:"at", link}` im Design-JSON, Kachel-Liste und Vorschau zeigen ArchiveTune-Icon; TV liest den Link aus dem Design, sendet `client_hello` (protocolVersion 1, sessionId `sess-1`, sessionKey `abc+def`, displayName „RoomDeck TV“), zeigt Player (Sonne/Rammstein/Cover, 0:10 → 0:11, 3:20) und Songtext-Widget (3 LRCLIB-Zeilen, aktive Zeile „Sonne scheint“ bei 10 s) auch bei ausgeschalteten Widgets, Knöpfe Zurück/Play-Pause/Weiter nur bei `allowGuestsToControlPlayback`, sendet `control_request` (`skip_next`, `pause`), blendet Knöpfe bei Verbot aus und wieder ein, OK auf Songtext vergrößert (lyr-open/expanded), erste Zurück verkleinert, zweite Zurück schließt (Chip aus, Widgets aus, Socket zu), erneutes Öffnen verbindet neu, Server-Abbruch zeigt „nicht erreichbar“ und verbindet nach 4 s neu, `isPending` zeigt „warte auf Freigabe“, `join_decision` approved zeigt Widgets, `kick` beendet mit Grund; keine JS-Fehler |
| Regression | `node scratch/test.js` (Studio 5.2.0 + RoomDeck TV, 185 Prüfungen), `node scratch/studio-check.js`, `node scratch/clock-check.js` | **ALL UI CHECKS OK (185)**, **18 passed, 0 failed**, **18 passed, 0 failed** |
| Builds | `RoomDeck-TV-3.3.0.wgt` 128 835 B `099c1bab89b4577e1ec51674cb436b4482402df52ad5b1e1a00062477438a7d0` (config.xml 3.3.0; `tv.js`, `tv.css`, `index.html` byte-gleich), `RoomDeck-Studio-5.2.0.apk` 706 276 B `fad0cb91184e34c0b1ad863c9b9084de05eced8fee8c3bb67a965f94d56b90f1` (versionCode 13, versionName 5.2.0; `app.js`, `index.html`, `app.css` byte-gleich), `RoomDeck-4.1.1.apk` unverändert 497 552 B `3b8cf8ca11dc033c753d153d5c7ca23843596deffddbe8835490e675fec6b48f` | `apksigner` v2/v3 OK, Signer `1ac986fe…f019b66`; `aapt2` Badging 5.2.0/13 |

**Nicht geprüft (4.2.0):** kein echtes Handy, kein echter Samsung-TV, ArchiveTune nicht ausgeführt. Der Test-Server spricht das Format aus ArchiveTunes Quelltext nach; ob die echte App den TV als Gast annimmt, ob der TV den Host-Port im WLAN erreicht, ob `i.ytimg.com`-Cover laden und ob LRCLIB im Tizen-3.0-Browser antwortet (CORS `*` per `curl` geprüft), zeigt erst das Gerät. Die Kachel startet ArchiveTune nicht – ArchiveTune muss auf dem Handy „Musik zusammen hören“ hosten.

### Uhr-Fix: RoomDeck TV 3.2.1 & RoomDeck Music TV 1.5.2, RoomDeck 4.1.1 (Release 4.1.1 / Music 1.5.2)

| Bereich | Prüfung | Ergebnis |
|---|---|---|
| Uhr (RoomDeck TV 3.2.1, Music TV 1.5.2) | `node scratch/clock-check.js` (Headless-Chromium, Tizen-Zeit nachgebildet, Tizen-Mock mit `tizen.time`; zweiter Durchlauf ohne `tizen.time`) | **18 passed, 0 failed**: RoomDeck TV zeigt die TV-Zeit (09:41:05 statt Browserzeit), Datum „Freitag, 25. Dezember“, tickt von 09:41:05 auf 09:41:09, aktualisiert sofort per Pfeiltaste (10:15:30), per `visibilitychange` (10:15:33), per `setDateTimeChangeListener` (11:22:44) und per `setTimezoneChangeListener` (08:05:06, Donnerstag, 1. Januar); Music TV: Kopf- und Startseiten-Uhr 09:41 → 09:42 (selbst), 09:43 per Taste, 09:44 per Rückkehr, 09:45 per Zeitzonen-Listener; ohne `tizen.time` nutzen beide `new Date()`, RoomDeck TV tickt weiter (Sekunden an), Music TV zeigt die Browserzeit; keine JS-Fehler |
| Regression | `node scratch/test.js` (Studio 5.1.0 + RoomDeck TV), `roomdeck/music/tests/test-core.js`, `tests/test-ui.js` | **185 OK**, **55 passed**, **168 passed, 0 failed** |
| Builds | RoomDeck TV 3.2.1 (`RoomDeck-TV-3.2.1.wgt`, 123 445 B, `7febde3c25b346ea85a22f84d2a608148fe58e78c96d013f7b2d0ef105fe0e80`), Music TV 1.5.2 (`RoomDeck-Music-TV-1.5.2.wgt`, 140 306 B, `0dc71ae68270a7474353d2fd3d33ac3e2ed923d5698ccef384908c4b47a81275`), Music 1.5.2 (`RoomDeck-Music-1.5.2.apk`, 382 542 B, `9e928bfed934ba9931eb0a41a5da7a8e78be9cef993f75bf3047f33d830409a8`, versionCode 12), RoomDeck 4.1.1 (`RoomDeck-4.1.1.apk`, 497 552 B, `3b8cf8ca11dc033c753d153d5c7ca23843596deffddbe8835490e675fec6b48f`, versionCode 16); Studio 5.1.0 unverändert (`ae27de7e…`) | `apksigner` v2/v3 OK, Signer `1ac986fe…f019b66`; WGT-`config.xml` 3.2.1 bzw. 1.5.2; `tv.js` in beiden WGTs byte-gleich mit der Quelle; Musik-APK enthält das neue WGT byte-gleich |

**Nicht geprüft (4.1.1):** kein echter Samsung-TV. Die Ursache der hängenden Uhr auf dem Gerät ist nicht nachgestellt; behoben sind die dokumentierten Tizen-Fallstricke (falsches/stehendes `new Date()` nach Standby, pausierte Langzeit-Timer, fehlende Aktualisierung nach Rückkehr). Ob die Uhr auf dem Tizen-3.0-Gerät nach Standby und über Nacht durchläuft, zeigt erst das Gerät. `tizen.time` ist im Test nachgebildet, nicht auf dem TV aufgerufen.

### RoomDeck Music 1.5.1, Studio 5.1.0, RoomDeck TV 3.2.0 & RoomDeck 4.1.0 (Release 4.1.0)

| Bereich | Prüfung | Ergebnis |
|---|---|---|
| Musik 1.5.1 Parser | `cd roomdeck/music && node tests/test-core.js` | 55 passed, 0 failed (FieldMask, 3 Clients, `EOM_VISITOR_DATA`, LRC-Parser, LRCLIB-Auswahl, Pipeline timed → Klartext → LRCLIB `/get` → `/search`, Fehlerfälle, `pickAudio.durationMs`) |
| Musik 1.5.1 Oberfläche | `roomdeck/music/tests/test-ui.js` (Headless-Chromium, Mock mit 30-s-Testton und Player-Länge 20 s, LRCLIB-Mock) | 168 passed, 0 failed; kein JavaScript-Fehler. Neu geprüft: Handy und TV zeigen 0:20 statt der Player-Länge 0:30; ohne YouTube-Songtext erscheinen drei zeitgestempelte LRCLIB-Zeilen mit Quelle „Quelle: LRCLIB“; Songtext-Kopf nennt die Quelle |
| Songtext live | `scratch/live-e2e.js` (lokaler Relay zu echtem YouTube Music, Handy- und TV-UI in Playwright, Titel „Hello“ / Adele) | Handy 49 zeitgestempelte Zeilen, TV 49 Zeilen, TV-Dauer 4:56; die maskierte timed-Antwort ist **7 734 Bytes** (vorher 637 KB ohne Maske); `session`-Zugriff auf `/youtubei/v1/next` liefert MPLYt |
| LRCLIB live | `LIVE_LR=1 scratch/live-e2e.js` (YouTube-`next` wird auf `{}` gestubbt, alles andere echt) | Handy und TV zeigen **63 zeitgestempelte Zeilen**; Aufruf `GET https://lrclib.net/api/get?track_name=Hello&artist_name=Adele&album_name=25&duration=296` → 200, 34 414 Bytes |
| Studio 5.1.0 + RoomDeck TV 3.2.0 | `node scratch/test.js` (Headless-Chromium, Demo-Brücke, 390 × 844; RoomDeck-TV-Teil 1920 × 1080) | **ALL UI CHECKS OK (185)**, 0 FAIL; alte Klassennamen und Defaults unverändert; CSS-Parität `node scratch/css-parity.js` → 16 824 Werte, 0 Unterschiede |
| Studio: neue Einstellungen + Icon-Bibliothek | `node scratch/studio-check.js` (Headless-Chromium, Demo-Brücke) | **18 passed, 0 failed**: Uhr-Schriftart/Schatten, Kachel-Stil/-Farbe/-Form/-Beschriftung, Hintergrund-Unschärfe/Farbton in Design und Vorschau; 97 Icons, Suche („netflix“, „ard“), Kategorie „TV & Mediatheken“, Vorschlag für YouTube-App-ID, PNG-Kopie in den Bilderspeicher (`data:image/png`), Kachel speichert `img/darkify-netflix.png` |
| Icon-Bibliothek | `js/icons-darkify.js` aus Darkify Color 3.1.0 (`assets/appfilter.xml`, 55 465 Pakete, 48 106 PNGs) | 97 Einträge, 7 Kategorien, 415 494 PNG-Bytes, 571 532 B JS; Kontaktbogen aller 97 Icons als Bild angesehen; Zuordnung nur über Paketnamen, Namen/Kategorien von Hand |
| Builds | Studio `RoomDeck-Studio-5.1.0.apk` 702 180 B `ae27de7e7aedf374ea558d38aa5e9a1452e74ee18a35702c1526bdae8e1cd82f` (versionCode 12), Musik `RoomDeck-Music-1.5.1.apk` 382 542 B `efd367b15cb7d3bbb62a262a9d6bc9eece6a4cc1db969be7b823be66509167d2` (versionCode 11), Music-TV `RoomDeck-Music-TV-1.5.1.wgt` 139 596 B `76fb20cfe18f0878e65ed27a354c5b865524ff8d69fb8059ec11966acabb5964`, TV `RoomDeck-TV-3.2.0.wgt` 122 408 B `1e83b97a60a144867a0529ef0578c10b2cd3a45b33aafd88e1a2d08cbe8c5aa2`, RoomDeck `RoomDeck-4.1.0.apk` 497 552 B `4356762d7284701c3da4bd450f6171b5dd4a9ac3e25bf345e217e13fc6b8cf91` (versionCode 15) | `apksigner verify` v2/v3 OK, Signer `1ac986fe…f019b66`; Badging 5.1.0/12, 1.5.1/11, 4.1.0/15; Studio-APK enthält `icons-darkify.js` und byte-gleiches `app.js`; Musik-APK enthält byte-gleiches `core.js` und die WGT mit SHA-256 `76fb20cf…`; WGTs mit Version 1.5.1 bzw. 3.2.0 im `config.xml` |
| Screenshots | `roomdeck/docs/studio-5-1-einstellungen.png`, `roomdeck/docs/studio-5-1-iconbibliothek.png` | angesehen: dunkler Editor mit Hintergrund-Panel (Weichzeichnen 6 px, Schwarz-Weiß, Kacheln ohne Beschriftung, violett gefärbt, eckig), Icon-Bibliothek mit Suche „netflix“, Kategorien, Netflix-Kachel und Vorschlag „Icon ‚YouTube‘ aus der Bibliothek nehmen“ |

**Nicht geprüft (4.1.0):** kein echtes Android-Handy und kein echter Samsung-TV (UE55M6399, Tizen 3.0 / Chromium M47). Die genaue Geräteursache für den fehlenden Songtext und die 10-Sekunden-Anzeige ist nicht reproduziert; die Fixes decken die wahrscheinlichen Ursachen ab (zu große timed-Antwort → FieldMask + drei Clients + LRCLIB; falsche `audio.duration` → Länge aus Player-Antwort/Zeile) und sind in Headless-Chromium gegen Attrappen sowie live gegen YouTube Music/LRCLIB geprüft. Ob Tizen 3.0 `filter: blur()`, die neuen Icon-PNGs über `/img/` und die Icon-Bibliothek im echten WebView flüssig darstellt, zeigen erst die Geräte.



### RoomDeck Studio 5.0.0 & RoomDeck Music 1.5.0 (Release 4.0.0)

| Bereich | Prüfung | Ergebnis |
|---|---|---|
| Musik 1.5.0 Parser | `cd roomdeck/music && node tests/test-core.js` | 43 passed, 0 failed (Log `scratch/test-core-music-1.5.0-final.log`) |
| Musik 1.5.0 Oberfläche | `roomdeck/music/tests/test-ui.js` (Headless-Chromium, Mock-Server mit `/tvstate`, `/tvlive`, `/tvcmd`, `/tvnow`, `/tvnowcmd`; lädt die neue TV-App aus `tv/`) | 164 passed, 0 failed; kein JavaScript-Fehler (Log `scratch/test-ui-music-1.5.0-final.log`) |
| Studio 5.0.0 + RoomDeck TV 3.1.2 | `node scratch/test.js` (Headless-Chromium, 390 × 844, Demo-Brücke; RoomDeck-TV-Teil unverändert 1920 × 1080) | ALL UI CHECKS OK (185): 111 Studio + 74 RoomDeck TV, 0 FAIL (Log `scratch/test-final-4.0.0.log`) |
| Studio: Scroll-Sicherheit |Test mit echten Wheel- und Touch-Gesten über Vorschau, Baustein-Leiste und Bedienfeld; `input[type=range]` in `index.html`/`app.js`: 0× (auch in der APK) | Design-JSON vor/nach der Geste identisch |
| Studio: Vollbild-Editor | Öffnen über „Im Vollbild bearbeiten“ und über Bausteine der Leiste; Bühne füllt 390 × 844; 7 Bausteine; −/+ inkl. Halte-Wiederholung und Grenzen; Ziehen/Größe nur im Vollbild; alle Einstellungen (Uhr/Datum, Hintergrund, Kacheln inkl. Kachel-Editor, Player, Songtext, TV-Code, TV-Menüs, Apps vom TV, Chat, Senden aus Editor und Seite); Touchpad/Schnellstart | bestanden |
| Design-JSON-Vertrag | `normalizeDesign`/`normalizeMusic` unverändert; RoomDeck-TV-Teil (74 Prüfungen) unverändert grün | bestanden |
| TV-CSS (Musik-TV) | Build-Assertion im WGT: 0 `var(--`, kein `backdrop-filter`, kein Grid, kein `gap:` (einziger Treffer der Suchmuster ist ein Kommentar); `js/tv.js` ES5 (0 Treffer für `=>`, `const`, `let`, Template-Strings) | bestanden; WGT-Einträge: `config.xml`, `index.html`, `icon.png`, `css/tv.css`, `js/core.js`, `js/tv.js`; `package="roomdeckmt"`, `id="roomdeckmt.home"`, Version 1.5.0 |
| Builds | `RoomDeck-Studio-5.0.0.apk` 288 408 B `7b3841e775095f4b71ca7e4cbc0fc61873188aea2ab1d554b71ac8485ae28b70` (versionCode 11), `RoomDeck-Music-1.5.0.apk` 374 350 B `fc3631df3f23f9eefc502b21d740fdd087bceb57243949ba53cfc61fc0a93387` (versionCode 10), `RoomDeck-Music-TV-1.5.0.wgt` 136 364 B `3d5ab6c0cacf0f52acb2797e7d320be5cf0031ec0b22f1a495b649c23eb6775b`; `RoomDeck-TV-3.1.2.wgt` 121 439 B `fccec0e4…` und `RoomDeck-3.1.2.apk` 497 552 B `7a3bfead…` unverändert | `apksigner verify` v2/v3 OK, Signer `1ac986fe…f019b66`; Badging 5.0.0/11 bzw. 1.5.0/10; eingebettete TV-WGT in der Musik-APK = `RoomDeck-Music-TV-1.5.0.wgt`; Studio-APK-Assets `app.js` byte-gleich mit der Quelle; 0× `4.2.0` in Studio-UI |
| Screenshots | neu erzeugt: `roomdeck/music/docs/screens/tv-*.png` (10 Bilder), `shots/studio-*.png`; kopiert nach `roomdeck/docs/studio-5-*.png` | angesehen: `tv-home`, `tv-player`, `tv-lyrics`, `tv-handoff`; `studio-1-start`, `studio-2-tv-app`, `studio-3-vollbild`, `studio-4-hintergrund`, `studio-6-player`, `studio-7-songtext` |

**Nicht geprüft (4.0.0):** kein echtes Android-Handy und kein echter Samsung-TV (UE55M6399, Tizen 3.0 / Chromium M47). Die neue Musik-TV-App, die automatische Übernahme per `/tvstate` (`autoplay:true`), der 250-ms-Songtext-Ticker, die Fernbedienung vom Handy (`/tvcmd`), „Aufs Handy holen“ und der Studio-Vollbild-Editor liefen nur in Headless-Chromium gegen Attrappen. Ob Tizen 3.0 die Oberfläche und den Songtext flüssig darstellt, ob `audio.play()` ohne Tastendruck startet (Rückfall: Knopf „Ton starten“) und wie sich der Editor auf einem echten Touchscreen anfühlt, zeigen erst die Geräte.

### RoomDeck TV 3.1.2, RoomDeck Music 1.4.2 & RoomDeck 3.1.2 (Release 3.1.2)

| Bereich | Prüfung | Ergebnis |
|---|---|---|
| Musik 1.4.2 Parser | `cd roomdeck/music && node tests/test-core.js` | 43 passed, 0 failed |
| Musik 1.4.2 Oberfläche | `roomdeck/music/tests/test-ui.js` (Headless-Chromium, Brücken-Attrappe) | 126 passed, 0 failed; kein JavaScript-Fehler |
| RoomDeck TV 3.1.2 / Studio 4.2.0 | `node scratch/test.js` (Headless-Chromium, 1920 × 1080), Log `scratch/test-3.1.2.log` | ALL UI CHECKS OK (152) |
| TV-CSS für Chromium M47 | unverändert gegenüber 1.4.1; Build-Assertion im Musik-WGT: 0 `var(--`; `scratch/css-parity.js` erneut ausgeführt | 16 824 Werte, 0 Unterschiede |
| TV-Paket-IDs (Fehler 118) | `config.xml` in `RoomDeck-TV-3.1.2.wgt`: `package="roomdecktv"`, `id="roomdecktv.home"`; `RoomDeck-Music-TV-1.4.2.wgt`: `package="roomdeckmt"`, `id="roomdeckmt.home"`; Python-Prüfung `[A-Za-z0-9]{10}` bestanden; alte IDs 0× in `config.xml`; Widget-Version 3.1.2 / 1.4.2 | bestanden |
| Builds | `RoomDeck-Music-TV-1.4.2.wgt` 159 226 B `2caceea7d17c611825ce9b1c99d8d97d7a00b53b4c1ceeb13f90dde4b80d7bdb`, `RoomDeck-TV-3.1.2.wgt` 121 439 B `fccec0e42eff028d0ceb78ea1b8289cf83baafa115afbe7ca252777f9036a40d`, `RoomDeck-Music-1.4.2.apk` 390 734 B `adee3f28d69da59b375c70099e4106c321f8b4e3cf911e1016773e9cf09ea478` (versionCode 9), `RoomDeck-3.1.2.apk` 497 552 B `7a3bfead664d04cee9cb241f675266449b514538a03c0398992433f2875075df` (versionCode 13), Studio 4.2.0 `68376971…` unverändert | bestanden; `apksigner verify` v2/v3, Signer `1ac986fe…f019b66`; eingebettete TV-WGT in Musik-APK hat SHA-256 `2caceea7…` = dist-WGT |
| Fehler 118 | Recherche in `docs/FEHLER-118.md`: (1) Paket-ID-Länge – Tizen-TV-IDs brauchen genau 10 Zeichen; `roomdecktv3` (11) / `roomdeckmusictv3` (16) ungültig; Apps2Samsung `PackageIdCollision.IdLength = 10`, aber `RandomizeAsync` → `RandomId(oldPackageId.Length)`; dein Protokoll: `install start` → `install failed[118]` in 399–426 ms, keine `installing[…]`-Zeilen; (2) Root-CA – neue Samsung-CAs (2025) für 2017er-TVs abgelehnt (Samsung/Tizen.Issues #92), alte Tizen-CA in Apps2Samsung bis 01.01.2027 gültig, 2017er-Testfall free-my-tv #597; (3) Speicher ~250 MB (jellyfin-tizen #243) | Ursache durch Quellen und Code belegt; Gerätetest steht aus |

**Nicht geprüft (3.1.2):** kein echtes Handy und kein echter Fernseher. Ob `RoomDeck-TV-3.1.2.wgt` und `RoomDeck-Music-TV-1.4.2.wgt` mit Apps2Samsung 3.3.3-beta und „Tizen certificate“ auf dem UE55M6399 installieren, zeigt erst dein Protokoll. Die 118-Erklärung im Abschnitt 3.1.1 (SHA-512/Issue #1143) ist damit überholt.

### RoomDeck TV 3.1.1, RoomDeck Music 1.4.1 & RoomDeck 3.1.1 (Release 3.1.1)

| Bereich | Prüfung | Ergebnis |
|---|---|---|
| Musik 1.4.1 Parser | `music/tests/test-core.js` | 43 passed, 0 failed |
| Musik 1.4.1 Oberfläche | `music/tests/test-ui.js` (Headless-Chromium, Brücken-Attrappe `AndroidMusic`) | 126 passed, 0 failed; kein JavaScript-Fehler |
| Musik 1.4.1 Wiedergabe-Fix | `PlaybackService.java` ohne `AudioFocusRequest`/`requestAudioFocus`/`abandonAudioFocus` gebaut; `classes.dex` mit `strings` geprüft: 0 Treffer für `AudioFocus` | gebaut und statisch geprüft; kein Lauf auf echtem Handy |
| TV-CSS für Chromium M47 | `scripts/tv-css.py`: 131 `var(--…)`-Stellen aufgelöst, 676 Theme-Zusatzregeln, 0 `var(--` im WGT-CSS; `scratch/css-parity.js` vergleicht 8 Theme-Kombinationen auf Fixture + echter `index.html` (49 Elemente): 16 824 Werte, 0 Unterschiede zur modernen `app.css` | bestanden |
| RoomDeck TV 3.1.1 | `scratch/test.js` (Headless-Chromium, 1920 × 1080) | 152/152 PASS |
| RoomDeck 3.1.1 | `helperVersion()` in DEX und Asset-`app.js`; `apksigner verify` (v2/v3, Signer `1ac986fe…`) | bestanden; kein Lauf auf echtem Handy |
| Builds | `RoomDeck-Music-1.4.1.apk` 390 734 B `7560e6e4…` (versionCode 8), `RoomDeck-Music-TV-1.4.1.wgt` 159 022 B `7534664f…`, `RoomDeck-TV-3.1.1.wgt` 121 362 B `714ba623…`, `RoomDeck-3.1.1.apk` 497 552 B `386f3e50…` (versionCode 12), `RoomDeck-Studio-4.2.0.apk` 284 312 B `68376971…` (unverändert) | bestanden |
| Fehler 118 | Befund aus den Screenshots: `app_id[ZO5f4f49b34C2ecR.home]` / `app_id[PoKa1ridstO.home]` = Zufalls-IDs von Apps2Samsung „Install under a new package id“ (Quelle: `PackageIdPolicy.NewId`, `PackageIdRewriter.RandomizeAsync`), Länge = ursprüngliche Paket-ID; Apps2Samsung 3.3.3-beta Release Notes: „Sign a renamed or patched package again on Tizen 4.1 to 6.x“ (#1143); UE55M6399 = T-KTS (KantS, 2017) → Tizen 3.0 / Chromium M47 | Ursache belegt; Gerätetest steht aus |

**Nicht geprüft (3.1.1):** kein echtes Handy (Ton, Audio-Fokus, Hintergrund-Wiedergabe), kein echter Fernseher (Installation über Apps2Samsung 3.3.3-beta, Darstellung in Chromium M47, Fernbedienung). Die CSS-Gleichheit wurde in modernem Chromium mit deaktivierten Übergängen gemessen, nicht in Chromium 47 selbst.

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

### RoomDeck TV 3.1.0, RoomDeck Music 1.4.0 & RoomDeck 3.1.0 (Release 3.1.0)

| Bereich | Prüfung | Ergebnis |
|---|---|---|
| Musik 1.4.0 Parser | `music/tests/test-core.js` | 43 passed, 0 failed |
| Musik 1.4.0 Oberfläche | `music/tests/test-ui.js` (Headless-Chromium, Brücken-Attrappe `AndroidMusic`): Meldung beim Abspielen (aktiv, spielt, Position, Geschwindigkeit, Titel), bei Pause, nach Schließen des Players (Hintergrund) und beim Tempowechsel; Fernbedienbefehl „Stopp“ entlädt den Titel, Brücke meldet `active:false`, `item:null` | 126 passed, 0 failed |
| RoomDeck TV 3.1.0 | `scratch/test.js` (Headless-Chromium, 1920 × 1080, Mock-Handy-Server): Widgets ausgeblendet ohne Kopplung, bei Offline, ohne Titel und nach Stopp; sichtbar bei pausiertem Titel; Fokus auf dem Songtext; „Vergrößern“ per Klick/OK → `#stage.lyr-open`, Panel 40/40/1840/1000 px, Ecken 64 px, Zeilen 72 px, aktive Zeile mittig (< 55 px Abweichung), Chip „Verkleinern“; `#bg` `blur(28px)`, Kacheln `blur(18px)` mit Deckkraft 0,45; OK verkleinert auf 760 × 470 px, 44 px, mittig, Chip „Vergrößern“; Zurück verkleinert statt die App zu beenden; Screenshots `shots/tv-5-lyrics-expanded.png` und `shots/tv-5-music-idle.png` angesehen | 152/152 PASS (erster Lauf mit Studio-Alt-Flake „PS5 ohne TV-Code“, zweiter Lauf 152/152) |
| Builds | `RoomDeck-Music-1.4.0.apk` 386 638 B `65cc1911…`, `RoomDeck-Music-TV-1.4.0.wgt` 155 013 B `65ea2133…`, `RoomDeck-TV-3.1.0.wgt` 121 325 B `770c5f82…`, `RoomDeck-Studio-4.2.0.apk` 284 312 B `68376971…` (neu gebaut, Quellstand 4.2.0 unverändert), `RoomDeck-3.1.0.apk` 493 456 B `ab4efe90…` | signiert (v2/v3, `1ac986fe…f019b66`); Badging: Musik 1.4.0 / versionCode 7, Studio 4.2.0 / versionCode 10, RoomDeck 3.1.0 / versionCode 11; WGTs: `config.xml` 3.1.0 mit `package="roomdecktv3"`, `id="roomdecktv3.home"`, `<name>RoomDeckTV</name>`; 1.4.0 mit `package="roomdeckmusictv3"`, `id="roomdeckmusictv3.home"`, `<name>RoomDeckMusicTV</name>`; `required_version="2.4"` |
| Fehler 118 | Recherche: Tizen 2.4 lehnt SHA-512-signierte WGTs ab (nur `install failed[118]`); Apps2Samsung v3.3.1 signierte beim Weg „neue Paket-ID“ mit SHA-512 (Issue #1143, behoben laut Projekt in v3.3.3-beta); außerdem können Leerzeichen im `<name>` und `application.info` 118 auslösen. Umgesetzt: neue Paket-IDs/Namen ohne Leerzeichen, `<author>`, Helfer auf Apps2Samsung v3.3.3-beta (RoomDeck 3.1.0: Download mit SHA-256 `ea272ff1…`, 41 923 152 B; RoomDeck Music 1.4.0: Link auf dieselbe Version) | Code gebaut; **am TV nicht geprüft**, Ursache ohne Gerät nicht beweisbar |

**Nicht geprüft (3.1.0):** echte Geräte. Die Hintergrund-Wiedergabe (Vordergrunddienst, Benachrichtigung, MediaSession, Aufweck-Sperre, Verhalten bei Bildschirm aus, Akku-Optimierung, Zurück-Taste) ist nur gebaut und statisch geprüft (Manifest, DEX-Klassen), nicht auf einem Android-Handy gelaufen. Das Vergrößern des Songtexts mit Blur ist in Chromium geprüft; ob Tizen 2.4 (Samsung 6 Series) die beiden `-webkit-filter: blur()` auf 1920 × 1080 flüssig zeichnet, ist offen (kein `backdrop-filter`, deshalb Hintergrund und Kacheln direkt geblurrt). Die Fernbedienungstasten sind mit Tastatur-Ereignissen im Browser geprüft.

**Zusatz-Testliste 3.1.0 am echten Gerät:**

1. `RoomDeck-TV-3.1.0.wgt` in Apps2Samsung **v3.3.3-beta** installieren (RoomDeck 3.1.0 lädt den Helfer). Klappt es weiter nicht: Schritte in der README unter „Wenn Apps2Samsung install failed[118] meldet“ testen und notieren, was passiert.
2. In RoomDeck Music 1.4.0 einen Titel starten, App verlassen, Bildschirm ausschalten: Spielt der Ton weiter? Erscheint die Benachrichtigung mit Play/Pause/Weiter? Bleibt der TV-Songtext an der richtigen Zeile? Auch nach 10–15 Minuten Pause weiterdrücken.
3. Am TV RoomDeck TV öffnen: Ohne Musik keine Widgets; Musik starten → Widgets erscheinen; pausieren → bleiben; in RoomDeck Music auf Stopp → Widgets verschwinden.
4. Am TV den Songtext mit den Pfeilen fokussieren, OK drücken: Panel fast vollflächig, Hintergrund/Kacheln verschwommen sichtbar, Kante sichtbar; OK und Zurück verkleinern; prüfen, ob die Animation flüssig ist.

### RoomDeck Studio 4.2.0, RoomDeck TV 3.0.2 & RoomDeck Music 1.3.2 (Release 3.0.2)

| Bereich | Prüfung | Ergebnis |
|---|---|---|
| Musik 1.3.2 | `music/tests/test-core.js`; `music/tests/test-ui.js` (ungeänderte App-Logik, nur WGT neu verpackt) | 43 passed, 0 failed; 123 passed, 0 failed |
| Studio 4.2.0 | `scratch/test.js` (Playwright, 390 × 844 @2x): Zieh-Ecke der Uhr ändert Größe und Breite (`clockScale`, `clockStretch`), Uhr-Breite-Regler, **Zusammen** setzt das Datum mittig unter die Uhr (Abstand ~34 × Uhrgröße) und blendet den Datum-Griff aus, Ziehen des Datums bewegt den ganzen Block, zurück auf **Getrennt**; Kacheln-Gruppe im Vorschau-Bild ziehen sowie Regler „Kacheln seitlich / höher / tiefer“, Größe **Riesig** (`tileSize: xl`); alte Prüfungen weiter grün | im Gesamtlauf enthalten |
| RoomDeck TV 3.0.2 | `scratch/test.js` (Playwright, 1920 × 1080): Uhr mit `scale(1.2) scaleX(1.4)`, Datum mittig darunter (Abstand ~41 px), `.tiles.ts-xl` mit 600-px-Kacheln, freie Position `left: 96 + tileX`, `bottom: 126 + tileY`, Zeile rutscht mit ◀ ▶ (`translateX(±644px)`), Fokus folgt; Junk-Werte weiter geklemmt (unbekannte Größe → `ts-m`) | im Gesamtlauf enthalten |
| Gesamt | `scratch/test.js`: 146 Browser-Prüfungen (Studio + TV) | `146/146 PASS` |
| Builds | `RoomDeck-Music-1.3.2.apk` (378 446 B, `06136e18…`), `RoomDeck-Music-TV-1.3.2.wgt` (154 131 B, `38fc95e5…`), `RoomDeck-Studio-4.2.0.apk` (284 312 B, `4af324ba…`), `RoomDeck-TV-3.0.2.wgt` (119 455 B, `b52d2475…`), `RoomDeck-3.0.0.apk` unverändert | signiert (v2/v3, `1ac986fe…f019b66`), Badging: Musik 1.3.2 / versionCode 6, Studio 4.2.0 / versionCode 10; WGTs mit `config.xml` 1.3.2 bzw. 3.0.2, Paket-IDs `roomdeck.musictv` / `roomdeck.tv` (klein), Rechte: Musik-TV nur `internet`, TV `internet`, `application.launch`, `tv.window` |
| Angesehen | Screenshots `shots/fix420-tv-joined.png` (Uhr länglich + Datum zusammen + Riesig-Kacheln), `fix420-tv-xl-next.png` (nach ▶: PS5 im Fokus, Zeile gerutscht), `fix420-studio-preview.png`, `fix420-studio-card.png` | wie erwartet |

**Nicht geprüft (3.0.2):** echte Geräte. Ob die neue Paket-ID und die reduzierten Rechte den Apps2Samsung-Fehler `install failed[118]` beheben, ist **offen** – die Ursache von 118 lässt sich ohne den TV nicht feststellen (Apps2Samsung nennt für 118 einen Paket-ID-/Konfigurationskonflikt; Tizen nennt u. a. Speicher, Zertifikat oder Manifest als Grund). Die Bedienung der neuen Kachel-Größe mit der Fernbedienung ist nur mit Tastatur-Ereignissen im Browser geprüft.

**Zusatz-Testliste 3.0.2 am echten Gerät:**

1. `RoomDeck-TV-3.0.2.wgt` in Apps2Samsung installieren. Klappt es weiter nicht (`install failed[118]`): Schritte in der README unter „Wenn Apps2Samsung install failed[118] meldet“ der Reihe nach testen und notieren, welcher Schritt geholfen hat.
2. In Studio Uhr-Breite auf 150 % stellen, „Zusammen“ wählen → am TV muss die Uhr breiter sein und das Datum mittig mit festem Abstand darunter stehen.
3. Kachel-Größe „Riesig“ wählen, Design senden → auf dem TV mit ◀ ▶ durch die Apps blättern; die Zeile muss ruhig zur nächsten Kachel rutschen.

### RoomDeck Studio 4.1.0, RoomDeck TV 3.0.1 & RoomDeck Music 1.3.1 (Release 3.0.1)

| Bereich | Prüfung | Ergebnis |
|---|---|---|
| Musik 1.3.1 Parser | `music/tests/test-core.js` (unverändert, Parser nicht angefasst) | 43 passed, 0 failed |
| Musik 1.3.1 Oberfläche | `music/tests/test-ui.js` in Headless-Chromium: Songtext, `/tvnow` + `/tvnowcmd` am Mock-Server, TV-Kopplung, Zertifikat-Hilfe; Push-Intervall 0,7 s und `playing` aus dem Audio-Zustand | 123 passed, 0 failed |
| Studio 4.1.0 | `scratch/test.js` (Playwright, 390 × 844 @2x): Zieh-Ecke `.pv-rsz` vergrößert den Player (Design + Vorschau + Reglerwert), Segment **Größter Bereich** (`info` / `controls` / `progress`) in Vorschau und Design-JSON, Rückkehr auf `info`; alte Widget-Prüfungen weiter grün | im Gesamtlauf enthalten |
| RoomDeck TV 3.0.1 | `scratch/test.js` (Playwright, 1920 × 1080): Songtext + Fortschritt laufen weiter, wenn die Handy-Uhr eine Stunde hinter der TV-Uhr liegt (`ts = Date.now() − 3600000`); Player mit `main: controls` (Knöpfe ≥ 110 px bei 1200 × 520), `main: progress` (große Zeit ≥ 90 px, dicker Balken); Junk-Werte werden auf die neuen Grenzen geklemmt (300 × 1080); Offline/Erholung, Fokus, Befehle, alte Designs | im Gesamtlauf enthalten |
| Gesamt | `scratch/test.js`: 133 Browser-Prüfungen (Studio + TV) | `133/133 PASS` |
| Builds | `RoomDeck-Music-1.3.1.apk` (378 446 B, `bcf36b1a…`), `RoomDeck-Music-TV-1.3.1.wgt` (154 143 B, `973e55b2…`), `RoomDeck-Studio-4.1.0.apk` (284 312 B, `e01eefe9…`), `RoomDeck-TV-3.0.1.wgt` (118 683 B, `9affeba6…`), `RoomDeck-3.0.0.apk` (unverändert) | signiert (v2/v3, RoomDeck-Schlüssel `1ac986fe…`), Badging: Musik `de.roomdeck.music` 1.3.1 / versionCode 5, Studio `de.roomdeck.bridge` 4.1.0 / versionCode 9; WGTs `config.xml` 1.3.1 bzw. 3.0.1 an der Wurzel |
| Angesehen | Screenshots `shots/fix-tv-controls.png`, `fix-tv-progress.png`, `fix-studio-controls.png`, `fix-studio-progress.png`, `fix-studio-card.png` (Chromium, Demo-Daten) | Varianten und Karte wie erwartet; Ecke-Griff sichtbar |

**Nicht geprüft (3.0.1):** echte Geräte. Die TV-Songtext-Korrektur ist nur mit verschobener Handy-Uhrzeit im Mock geprüft, nicht auf einem echten Tizen-Fernseher mit falsch gehender Uhr. Die Navigationsleisten-Korrektur der Handy-App (Insets-Padding in `MainActivity` ab Android 15) ist nur gebaut und per Code-Abgleich mit RoomDeck Studio geprüft – nicht auf einem Android-15-Gerät angesehen.

**Zusatz-Testliste 3.0.1 am echten Gerät:**

1. RoomDeck Music 1.3.1 auf dem Handy installieren und öffnen: Tabs unten, Mini-Player und Sheets müssen vollständig über der System-Navigationsleiste stehen.
2. RoomDeck TV 3.0.1 und Studio 4.1.0 installieren; in Studio unter **Musik-Widgets** beim Player **Größter Bereich** auf „Steuerung“, dann „Fortschritt“ stellen und jeweils Widgets an der Ecke unten rechts größer ziehen → Vorschau und TV zeigen große Knöpfe bzw. große Zeit.
3. Song abspielen, RoomDeck TV verbinden: Der Songtext muss durch alle Zeilen mitlaufen (nicht auf der ersten Zeile stehen bleiben), auch wenn die TV-Uhr falsch geht; Fortschritt und Zeit laufen flüssig.
4. Player-Knöpfe (Weiter, Zurück, Play/Pause, Stopp) mit der Fernbedienung testen; Fokusring bleibt nach Design-Wechsel erhalten.

### RoomDeck Studio 4.0.0, RoomDeck TV 3.0.0 & RoomDeck Music 1.3.0 (Release 3.0.0)

| Bereich | Prüfung | Ergebnis |
|---|---|---|
| Musik 1.3.0 Parser | `music/tests/test-core.js`: zeitgestempelter Songtext (`ANDROID_MUSIC`-Client, echte Antwort als Fixture mit 35 Zeilen), Instrumental-Erkennung (`♪`), Klartext-Fallback, bestehende Parser | 43 passed, 0 failed |
| Musik 1.3.0 Oberfläche | `music/tests/test-ui.js` in Headless-Chromium: Hervorhebung, Auto-Zentrierung, Zeilensprung, Instrumental-Punkte, Klartext-Fallback, `/tvnow` + `/tvnowcmd` am Mock-Server, RoomDeck-TV-Kopplung über ntfy, Zertifikat-Hilfe im TV-Sheet, TV-Songtext 42 px; Screenshots `music/docs/screens/phone-lyrics.png`, `tv-lyrics.png` angesehen | 123 passed, 0 failed |
| Studio 4.0.0 | Chromium (Playwright), 390 × 844 @2x: Karte Musik-Widgets, alle Regler/Schalter/Segmente, Ziehen beider Widgets im Vorschaubild, Demo-Titel, „Musik-Widgets zurücksetzen“, Senden; Regression der alten Funktionen | im Gesamtlauf enthalten |
| RoomDeck TV 3.0.0 | Chromium (Playwright), 1920 × 1080, Tizen-Mocks: alte Designs ohne `music` (keine Widgets), neue Widgets mit Player/Songtext, alle Optionen (dunkel, transparent, Farben, Ecken, Steuerung, Ausrichtung, Schriftgröße, Stil), Junk-Werte werden geklemmt, 2D-Fokus mit Pfeiltasten, OK/Klick sendet Befehle, Offline + Erholung, echte ntfy-Kopplung `RDMUSIC`, Mock-Handy-Server; Screenshots `shots/tv-4-music-widgets.png`, `tv-4-music-options.png` angesehen | bestanden |
| Gesamt | `scratch/test.js`: 126 Browser-Prüfungen (Studio + TV) | `126/126 PASS` |
| Builds | `RoomDeck-Music-1.3.0.apk` (378 446 B), `RoomDeck-Music-TV-1.3.0.wgt` (154 135 B), `RoomDeck-Studio-4.0.0.apk` (280 216 B), `RoomDeck-TV-3.0.0.wgt` (116 613 B), `RoomDeck-3.0.0.apk` (493 456 B) | signiert (v2/v3, RoomDeck-Schlüssel `1ac986fe…`), Badging: Musik `de.roomdeck.music` 1.3.0 / versionCode 4, Studio `de.roomdeck.bridge` 4.0.0 / versionCode 8, RoomDeck `de.roomdeck.app` 3.0.0 / versionCode 5; WGTs ohne Signaturdateien, `config.xml` an der Wurzel |

**Nicht geprüft (3.0.0):** echte Geräte (Handy, TV, Apps2Samsung-Dialog, Samsung-WebView/Tizen-WebKit), echte YouTube-Music-Antworten auf dem Gerät (nur Fixture + Live-Abruf aus der Sandbox), WLAN-Betrieb zwischen Handy und TV, Verhalten bei stark abweichender TV-Uhr, Fernbedienungstasten im 2D-Fokus am TV, Dauerbetrieb von Polling/Ticker. Die Kopplung zu RoomDeck TV und die Musik-TV-App wurden mit echtem ntfy und einem Mock-Handy-Server geprüft, nicht mit einem echten Gerät.

**Zusatz-Testliste 3.0.0 am echten Gerät:**

1. RoomDeck TV 3.0.0 per Apps2Samsung installieren; meldet Apps2Samsung „anderes Zertifikat“: **Entfernen und installieren** tippen, danach den oben rechts angezeigten TV-Code in Studio eintragen.
2. In Studio unter **Musik-Widgets** beide Widgets einschalten, verschieben, Stil/Farben ändern → **An TV senden** → Widgets erscheinen an der richtigen Stelle.
3. In RoomDeck Music 1.3.0 unter **TV → 3 · RoomDeck TV** den TV-Code eingeben → **Verbinden**; Song abspielen → Player und Songtext laufen mit, aktive Zeile hell und dick, Nachbarn gedimmt.
4. Auf dem TV mit den Pfeiltasten zu den Player-Knöpfen wechseln und **OK** drücken: Weiter, Zurück, Play/Pause und Stopp müssen auf dem Handy wirken.
5. Handy-App schließen oder WLAN trennen → TV zeigt „Handy nicht erreichbar“; zurück → verbindet sich wieder.
6. RoomDeck Music auf dem Handy öffnen: Songtext-Taste antippen → aktive Zeile leuchtet, die Liste scrollt mit; Zeile antippen springt zur Zeitmarke; Titel ohne timed Lyrics zeigt Klartext mit Hinweis.

### RoomDeck Studio 3.0.0 & RoomDeck TV 2.0.0 (Release 2.0.0)

| Bereich | Prüfung | Ergebnis |
|---|---|---|
| Syntax | `node --check` für `tv/js/tv.js`, `bridge/src/main/assets/www/js/app.js`, `scratch/test.js` | bestanden |
| Vorschau (Browser) | Chromium (Playwright), 390 × 844 bei 2-facher Pixeldichte, Demo-Native-Schicht: Live-Vorschau mit Uhrzeit/Datum, **Uhr mit Mauszeiger im Bild ziehen** (Position px im 1920×1080-Bild), **Datum ziehen**, Größenregler (Uhr 150 % → `scale(1.5)`, Datum 140 %), „Uhr & Datum zurücksetzen“ → 96/62/1 und 96/240/1; neue Regler Hintergrund (Glut), 12 h, Sekunden, Datum „Zahlen“, Abdunkeln stark, Textfarbe Gold, Kachelgröße klein, Ausrichtung Mitte, TV-Code aus; Vorschau zeigt Klassen/Positionen/Texte passend; Uhr aus/on | bestanden |
| TV-Menüs + App-Liste (Browser, Demo) | Klicks auf Bildmodus/Bildformat/Art Mode senden `pmode`, `psize`, `ambient` an die Demo-Brücke, Hinweis nennt das Menü; „Apps vom TV laden“ → 5 Chips, Tipp auf „WOW“ legt Kachel an (4 Kacheln, Vorschau zeigt sie), doppelter Tipp auf YouTube legt keine zweite an | bestanden |
| App-Liste (JVM) | `bridge/tools/TvAppsTest.java` mit `TvApps.java`: einfache Antwort, doppelt kodiertes `data`, String-Array, Müll/kein Event, Dedupe + ungültige IDs/leere Namen, Escapes/Steuerzeichen, Cap 80, `count`, neue Tastennamen, `appsListMessage` | 32 PASS, `ALL OK` |
| TV-Oberfläche | Chromium (Playwright), 1920 × 1080: alte Designs (`clock:"small"` → `scale(0.44)`, Datum automatisch bei 140 px) und neue freie Widgets (Uhr 300/120, `scale(1.5)`, Gold, Sekunden; Datum 420/500, `scale(1.5)`, `24.12.2026`; Preset Frost; Kacheln groß + mittig; TV-Code ausgeblendet); Müllwerte werden geklemmt/ersetzt (`scale(99)` → 3, X −9999 → −300, unbekannte Farbe → Weiß, unbekanntes Preset → Aurora, `hideCode:"maybe"` → aus); Uhr aus → Uhr versteckt, kleines Zeichen sichtbar; Tizen-Mocks (Launch, HDMI, Zurück), ntfy-Sync, 1280 × 720-Skalierung | bestanden |
| Protokoll + LAN (JVM) | `bridge/tools/protocol_test.py` (Mock-TV, REST, ntfy, Maus, Wake-on-LAN), `bridge/tools/LanServerTest.java` | `ALL OK` / 13 Prüfungen, `ALL OK` |
| Gesamt | 90 Browser-Prüfungen (Studio + TV) | `ALL UI CHECKS OK (90)` |
| Builds | `scripts/build-bridge-apk.sh` → `RoomDeck-Studio-3.0.0.apk` (276 120 B), `scripts/build-tv-wgt.sh` → `RoomDeck-TV-2.0.0.wgt` (108 271 B), `scripts/build-apk.sh` → `RoomDeck-2.0.0.apk` (493 456 B) | signiert (v2/v3, RoomDeck-Schlüssel `1ac986fe…`), Badging: Studio `de.roomdeck.bridge` 3.0.0 / versionCode 7, RoomDeck `de.roomdeck.app` 2.0.0 / versionCode 4; WGT 2.0.0, 5 Einträge, `config.xml` an der Wurzel |
| Release | Studio-APK, TV-WGT und RoomDeck-APK aus Release 2.0.0 heruntergeladen, SHA-256 mit den lokalen Builds verglichen, Signatur geprüft | identisch; Studio `b2e1cb62…`, WGT `7ed5b387…`, RoomDeck `8a08926c…`; Signer Studio + RoomDeck `1ac986fe…` (gleich wie 1.3.0); WGT `config.xml` Version 2.0.0 |

**Nicht geprüft (2.0.0):** Ziehen mit echtem Finger in der WebView (nur Maus/Pointer-Events in Chromium), Darstellung der Vorschau in der Android-WebView, echte TV-Menüs hinter den Tasten `KEY_PMODE`, `KEY_PICTURE_SIZE`, `KEY_AMBIENT`, `KEY_CAPTION` (modellabhängig), echte `ed.installedApp.get`-Antwort eines Samsung-TVs (JVM nur mit Mock-JSON), Verhalten bei stummem TV (7-s-Wächter nur im Code, nicht am Gerät), freie Widget-Positionen/Skalierung in der Tizen-WebView.

**Zusatz-Testliste 2.0.0 am echten Gerät:**

1. Studio → TV-App: Uhr im Vorschaubild mit dem Finger nach rechts unten ziehen, Uhr-Größe auf 150 %, Datum auf 140 % → **An TV senden** → am TV müssen Uhr und Datum an der neuen Stelle und größer erscheinen.
2. Textfarbe Gold, Hintergrund Frost, Kacheln Groß + Mitte, Datum Zahlen, Sekunden an senden → TV prüfen; danach TV-Code ausblenden → Chip oben rechts verschwindet.
3. „Uhr aus“ senden → oben links erscheint das kleine RD-Zeichen; „Uhr an“ senden → Uhr kommt zurück.
4. TV-Einstellungen: Bildmodus, Bildformat, Tools, Einstellungen, Art Mode, Untertitel testen – welcher Knopf welches Menü öffnet, notieren (je nach TV-Modell verschieden).
5. „Apps vom TV laden“ tippen: Kommt eine Liste, eine App antippen → Kachel erscheint in Vorschau und auf dem TV. Kommt nach ~7 s der Hinweis, dass der TV nicht geantwortet hat, ist das bei neueren Geräten erwartet.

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
