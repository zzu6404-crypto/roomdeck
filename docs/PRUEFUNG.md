# Prüfung & Testliste

Stand: Version 1.0.9 (23.12.2026). Diese Datei sagt ehrlich, was geprüft wurde – und was nicht.

## Was automatisch geprüft wurde

| Bereich | Prüfung | Ergebnis |
|---|---|---|
| Oberfläche | Chromium (Playwright) mit denselben HTML/CSS/JS-Dateien wie im APK, 320 / 360 / 412 / 1024 px | kein waagerechtes Überlaufen, keine Konsolenfehler |
| Bedienbarkeit | Heuristische UX-Prüfung der Screenshots (Nielsen, WCAG 2.1, Fitts, Hick, Fogg u. a.) plus Messung im Browser: Zielgrößen und Kontraste | 5 kleine Funde, alle in 1.0.9 behoben: Schritt-Punkte 28 × 34 → 61 × 44 px (zwei Reihen), Fußleisten-Links 36 → 44 px, inaktive Tabs 4,44:1 → 6,05:1, Kicker 4,13:1 → 6,46:1, Kopf-Chip 28 → 34/36 px |
| Design | 5 Zonen, 4 Tabs, Vollbild, „Anpassen“ (4 Akzente, Uhrformat, Akku-Regler), Speichern über Neuladen | bestanden |
| Einrichtung | 10 Schritte vor/zurück, „Erledigt & weiter“, Fortschritt, „Alle 10 Schritte“, Abschluss-Dialog, Fortschritt zurücksetzen (2-Tap) | bestanden |
| Hilfe & Extras | Hilfe-Sheet (6 Abschnitte), „Bildschirm anlassen“ (inkl. Native-Mock `setKeepScreenOn`), Tab-Wiederaufnahme beim Neustart | bestanden |
| Fernbedienung | Steuerkreuz, OK, Home, Zurück, Tastatur (Pfeile, Enter, 1–5, Escape), Widget-Details | bestanden |
| Export | 4 Akzente an den öffentlichen Couch-TV-Konverter (`POST /api/publish`, `op: "convert"`) | HTTP 200, `ok: true`, „It passes every couch-tv check.“, `unmapped: []`, `dropped: []` |
| Native-Brücke | Mock-Tests: IP, Kopieren, Links, Helfer-Phasen (`progress`, `ready`, `permission`, `installer`, `error`), MB-Anzeige, Deep-Link-Fallback, Speichern/Teilen, JSON kopieren | bestanden |
| APK | `aapt2`-Build, `apksigner verify` (v2/v3, gleicher Signer je Version), Badging (Paket, minSdk 26, targetSdk 35, Version/versionCode), Assets und DEX-Inhalt | bestanden |
| Veröffentlichung | Release-APK heruntergeladen, SHA-256 mit lokalem Build verglichen | identisch |

Jede Version 1.0.0–1.0.9 wurde vor der Veröffentlichung gebaut, in Chromium getestet (soweit die Änderung die Oberfläche betraf) und nach dem Upload erneut heruntergeladen und per SHA-256 verglichen.

## Was nicht geprüft wurde

Es gab **kein echtes Android-Handy, keinen Emulator und keinen Samsung-TV**. Deshalb sind diese Punkte nur gebaut, statisch geprüft oder mit Native-Mock getestet – nicht auf Gerät:

- Start der WebView-App, Ladezeit, Zurück-Geste (Android 13+), Tastatur-Insets
- Installer-Dialog, Berechtigung „Unbekannte Apps installieren“, automatischer Installer nach dem Erlauben
- Download und SHA-256-Prüfung der Apps2Samsung-APK auf dem Handy
- Deep Link `apps2samsung://source?url=…` und der Fallback über die kopierte WGT-URL
- Samsung-Anmeldung, Couch-TV-Quelle, TV-Verbindung, Autorun Last App, Design auf dem TV
- „Design speichern“ (MediaStore/Downloads), „Design teilen“ (Teilen-Menü), Zwischenablage, Vibration
- „Bildschirm anlassen“ (`FLAG_KEEP_SCREEN_ON`), Schnellverknüpfungen (App-Symbol lange drücken), WebView-Neustart nach Absturz, Fehlerseite „Neu laden“

## Testliste für das echte Handy

Wenn du die APK installiert hast, sind das die schnellsten Proben (ca. 5 Minuten):

1. **Info-Tab öffnen** → bei „Version“ muss `1.0.9` stehen, Modus „Android-App“.
2. **Schritt 1** → IP wird angezeigt (nicht leer, keine `127.…`), „IP kopieren“ zeigt eine Meldung.
3. **Schritt 2** → „Laden & installieren“: Fortschritt in Prozent und MB, danach SHA-256-Prüfung und Android-Installer. Falls „Unbekannte Apps installieren“ fehlt: erlauben, zurück zu RoomDeck – der Installer öffnet sich von selbst.
4. **Schritt 5** → „Couch TV in Apps2Samsung öffnen“ → Apps2Samsung startet mit der Couch-TV-Quelle. Kommt nur „Link nicht angenommen“, ist die App offen und der WGT-Link kopiert.
5. **Einrichtung unten** → „Bildschirm anlassen“: Display bleibt an; nochmal tippen: wieder aus.
6. **Design-Tab** → „Design teilen“ → „Design speichern“: Datei `game-room.roomdeck.json` erscheint unter Downloads/RoomDeck; „Design teilen“ öffnet das Teilen-Menü.
7. **App-Symbol lange drücken** → „Einrichten“ und „Design“ öffnen die richtige Seite.
8. **Einrichten, App schließen, neu öffnen** → die App landet wieder bei deinem Schritt.

Wenn etwas nicht klappt: In der Einrichtung unten auf „Hilfe & Fehlersuche“ tippen oder die Beobachtung notieren (Schritt, Meldung auf dem Bildschirm).
