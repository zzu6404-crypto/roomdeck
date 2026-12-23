# Third-Party Notices

RoomDeck ist ein unabhängiges Projekt und steht in keiner Verbindung zu Couch TV, Samsung oder den unten genannten App-Anbietern. Alle Namen und Marken gehören ihren Inhabern.

## Couch TV (nur Referenz und offener Link)

- Projekt: Couch TV von Joshua Seage – <https://github.com/Seagey/couch-tv>
- Lizenz: MIT License, Copyright (c) 2026 Seagey
- Verwendung: Die öffentlich abrufbaren Designdaten des Designs „Gamers Room“ (Game Room), die öffentlich beschriebenen Samsung-Einrichtungsschritte und die öffentliche Couch-TV-Studio-Seite dienten als Vorlage für das Reverse Engineering. Es wurde kein Quellcode von Couch TV in RoomDeck kopiert. Das Design „Gamers Room“ bleibt das Werk seines Urhebers; RoomDeck liefert eine eigene Nachbildung der Darstellung und eine Format-Datei, die mit Couch TV kompatibel ist.
- Nicht in RoomDeck enthalten: Couch-TV-Logos, Original-Szenenbilder, Original-App-Symbole oder die Datei `couch-tv-samsung.wgt`. Die App wird auf dem TV über den offiziellen Release-Link bezogen (`https://github.com/Seagey/couch-tv/releases/latest/download/couch-tv-samsung.wgt`).

## Apps2Samsung (Helfer-App, nicht eingebaut)

- Projekt: Apps2Samsung – <https://github.com/Apps2Samsung/Apps2Samsung>
- Lizenz: GPL-3.0 (ab Version 3.3; bis 3.2.1 MIT), Copyright bei den Apps2Samsung-Mitwirkenden
- Verwendung: RoomDeck enthält keinen Code von Apps2Samsung. Es lädt die offizielle Android-APK der Version 3.3.1 von der GitHub-Release-Seite herunter, prüft ihre SHA-256-Prüfsumme (`aa2edcdb5272266da618bf1e361a391022b8dbf5f1fed54ccc482ca6a12178e7`) und übergibt sie an den Android-Installer. Außerdem öffnet RoomDeck Apps2Samsung über die dokumentierte Schnittstelle `apps2samsung://source?url=…`.
- Die App wird erst auf dem Gerät des Nutzers installiert; sie ist nicht Teil des RoomDeck-APKs.

## Schriften

- **Nunito** – Copyright 2014 The Nunito Project Authors (<https://github.com/googlefonts/nunito>), SIL Open Font License 1.1
- **Inter** – Copyright 2016 The Inter Project Authors (<https://github.com/rsms/inter>), SIL Open Font License 1.1
- Beide Schriftdateien (`woff2`) werden unverändert mitgeliefert. Der Lizenztext der SIL OFL 1.1 steht unter <https://openfontlicense.org>.

## Grafiken in RoomDeck

- Die drei Szenenbilder `scene-lake.jpg`, `scene-clouds.jpg` und `scene-coast.jpg` sowie das App-Icon sind eigene, für dieses Projekt erzeugte Motive.
- Die Symbole im TV-Design (Spiele-Kacheln, Batterie-Ringe, App-Kacheln) und die Schritt-Illustrationen sind eigene, vereinfachte Zeichnungen. Markennamen wie Xbox Cloud, GeForce NOW, Steam Link, Twitch, YouTube, Crunchyroll, Netflix, Spotify und Stremio werden nur beschreibend genannt, um das nachgebaute Design wiederzugeben.

## Android / Android SDK

RoomDeck nutzt ausschließlich die Android-Standard-APIs. Das APK enthält keine Bibliotheken von Drittanbietern außer den genannten Schriftdateien und eigenen Bildern.
