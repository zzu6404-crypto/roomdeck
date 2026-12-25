# Reverse Engineering: `install failed[118]` auf dem Samsung UE55M6399

Stand: 25.12.2026. Untersuchung der Fehlermeldung aus den Apps2Samsung-Screenshots, des
Tizen-Installationswegs und des eigenen Fernsehers. Kein Gerätetest in dieser Sandbox.

## 1. Befund aus deinen Screenshots

Gerät: **UE55M6399** (2017, T-KTS/KantS, Firmware T-KTSDEUC-1410.1, **Tizen 3.0 / Chromium M47**).
Apps2Samsung meldete am 25.12.2026 für beide Pakete `install failed[118]` nach 399–426 ms:

```text
install QgqfO0nbdZy.home
package_path /home/owner/share/tmp/sdk_tools/RoomDeck-TV-3.1.1.wgt
was_install_app return WAS_TRUE
app_id[QgqfO0nbdZy.home] install start
app_id[QgqfO0nbdZy.home] install failed[118]
spend time for wascmd is [426]ms
cmd_ret:0
```

Wichtig: Zwischen `install start` und `install failed[118]` steht **keine** `installing[…]`-Zeile.
Der TV lehnt das Paket also ganz am Anfang ab, bevor er es auspackt oder installiert. Die IDs in
den Screenshots:

| Screenshot | App-ID | Länge | Ursprung |
|---|---|---|---|
| RoomDeck-TV 3.1.1 (10:25) | `QgqfO0nbdZy.home` | 11 | Zufalls-ID aus `roomdecktv3` (11) |
| RoomDeck-TV 3.1.1 (10:25, 1. Versuch) | `PoKa1ridstO.home` | 11 | Zufalls-ID aus `roomdecktv3` (11) |
| RoomDeck-TV 3.1.1 (10:28) | `MOnXfV41QTD.home` | 11 | Zufalls-ID aus `roomdecktv3` (11) |
| RoomDeck-Music-TV 1.4.1 (10:29) | `3Ik0ctGzuBxAMV5B.home` | 16 | Zufalls-ID aus `roomdeckmusictv3` (16) |
| RoomDeck-Music-TV (früher) | `ZO5f4f49b34C2ecR.home` | 16 | Zufalls-ID aus `roomdeckmusictv3` (16) |

Das Protokoll sagt selbst, warum die IDs so aussehen: „Paket-ID `roomdecktv3 → PoKa1ridstO` auf
diesem TV (für Updates gemerkt)“. Apps2Samsung hat umbenannt, aber die Länge beibehalten.

## 2. Was bedeutet Fehler 118?

118 ist bei Tizen der Sammelcode für „Installation nicht möglich“ (Samsung Developer FAQ Q24;
You.i-Doku, zitiert in jellyfin-tizen #243). Tizen 4+ hängt manchmal einen Untercode an; **Tizen 3.0
druckt nur `[118]`**. Die bekannten Untercodes:

| Code | Bedeutung |
|---|---|
| `[118, -12]` | Zertifikat/Signatur abgelehnt (Kette, Ablauf, Uhrzeit) oder gleiche ID mit anderem Zertifikat |
| `[118, -19]` / `[118019]` | Manifest nicht lesbar / „Parsing error“ |
| `[118, -22]` / `[118022]` | Security-Manager lehnt die Paket-ID ab |
| `[118, -4]` | „operation not allowed“: neuere Tizen-Version nötig oder Recht/Privileg nicht erlaubt |
| `[116]` | `download failed[116]`: kein Platz auf dem TV |

In Apps2Samsung (`Apps2Samsung.Core/Sdb/TizenInstallDiagnostics.cs`) gilt ein **nacktes**
`install failed[118]` als Paket-ID-/Konfigurationskonflikt (`IsPackageIdConflict`). Die App
versucht dann Erholung: alte Kopie entfernen, neu installieren, notfalls neue Zufalls-ID
(`PackageIdRewriter.RandomizeAsync`). Genau das zeigt dein Protokoll.

## 3. Ursache 1 (belegt): Paket-IDs waren 11 und 16 Zeichen lang – Tizen verlangt genau 10

- **Tizen-Doku:** Die `package`-ID einer Tizen-Web-App „consisting of 10 characters (0~9, a~z,
  A~Z)“ (docs.tizen.org, Config Editor). Samsung-TV-Anleitungen sagen: **genau 10 alphanumerische
  Zeichen**, keine Bindestriche/Punkte. Ist die ID ungültig, endet das Sideloading laut
  device.io-Doku in `install failed[118, -19], reason: Parsing error` – auf älteren Sets wie
  Tizen 3.0 bleibt nur das nackte `[118]`.
- **Unsere Pakete:** `roomdecktv3` = **11** Zeichen, `roomdeckmusictv3` = **16** Zeichen. Beide
  verletzen die Regel. `required_version="2.4"`, `<name>` ohne Leerzeichen und die Rechte sind in
  Ordnung; RoomDeck Music TV hat nur das öffentliche Recht `internet` und scheitert identisch –
  Rechte sind also nicht die Ursache.
- **Apps2Samsung kennt die Regel selbst:** `PackageIdCollisions.IdLength = 10` („Tizen web package
  ids are ten alphanumeric characters“), abgeleitete IDs sind 10 Zeichen. Der Umbenenn-Pfad für
  „Unter neuer Paket-ID installieren“ kopiert aber die **alte Länge**:
  `RenameAsync(wgtPath, RandomId(oldPackageId.Length))`; `IsValidPackageId` prüft nur „alphanumerisch“,
  nicht die Länge. Aus 11 wurden deshalb wieder 11, aus 16 wieder 16 Zeichen – jede Wiederholung
  blieb ungültig.
- **Zeitverhalten:** Die Ablehnung kommt nach ~0,4 s direkt nach `install start`, ohne
  `installing[…]`. Das passt zum Manifest-/ID-Parser, der vor dem Auspacken prüft. Zertifikatsfehler
  auf 2017er-Sets erscheinen in Vergleichsfällen erst nach `installing[8…22]` (TizenBrew #239: 1,9 s;
  free-my-tv #597: ~1 s).
- **Gegenprobe an funktionierenden 2017er-Installationen:** Free My TV (`FreeMyTVio`, 10 Zeichen,
  Tizen 3.0), TizenBrew (`xvvl3S1bvH`, 10 Zeichen, Tizen 3.0) und Jellyfin (`AprZAARz4r`, 10
  Zeichen, Tizen 3.0) nutzen alle genau 10 Zeichen.

**Korrektur der früheren Vermutung:** Die in Release 3.1.1 genannte Ursache (Apps2Samsung 3.3.1
signiere umbenannte Pakete mit alter Signatur, Issue #1143) traf hier nicht zu. Die Release Notes
zu v3.3.3-beta nennen ausdrücklich „Tizen 4.1 to 6.x“; der UE55M6399 läuft auf Tizen 3.0. Die
Zufalls-IDs waren nur ein Symptom – ihre Länge war das eigentliche Problem.

**Fix (in 3.1.2 / 1.4.2 umgesetzt):**

| App | alt | neu (Paket / App-ID) | Version |
|---|---|---|---|
| RoomDeck TV | `roomdecktv3` (11) / `roomdecktv3.home` | `roomdecktv` (10) / `roomdecktv.home` | 3.1.2 |
| RoomDeck Music TV | `roomdeckmusictv3` (16) / `roomdeckmusictv3.home` | `roomdeckmt` (10) / `roomdeckmt.home` | 1.4.2 |

Am App-Code ändert sich nichts; nur die `config.xml`-IDs, Versionsnummern und Hilfetexte sind neu.

## 4. Ursache 2 (stützt sich auf Quellen, nächster möglicher Blocker): Root-CA-Wechsel bei 2017er-TVs

Samsung hat die Root-CA gewechselt. Ein Samsung-Mitarbeiter in `Samsung/Tizen.Issues#92` (Juni
2026): Ältere Modelle haben eine andere Samsung-Root-CA; die Server für Zertifikate der alten CA
sind abgeschaltet; 2017er- und 2019er-Modelle scheiterten auch mit dem neuen Tizen-Tool 10.3.6;
Abhilfe wäre ein Firmware-Update – der UE55M6399 ist EOL und bekommt keins.

- Die in Apps2Samsung eingebetteten Samsung-CAs sind neu: `vd_tizen_dev_author_ca.cer`
  (CN=`Samsung VD Author CA`, Issuer `Tizen Developers Root Class`, gültig 19.06.2025–2040).
  Ein heute über Samsung-Konto erzeugtes Zertifikat hängt an dieser neuen Kette und ist für
  2017er-TVs nicht prüfbar. Apps2Samsung nutzt standardmäßig ein **Samsung certificate**.
- Apps2Samsung bietet seit 3.2.0 unter **Einstellungen → Installieren → Signierung** ein
  **Tizen certificate** an (kein Samsung-Konto, keine DUID). Die eingebettete CA ist die alte:
  `tizen-developer-ca.cer` (CN=`Tizen Developers CA`, Issuer `Tizen Developers Root`, gültig
  01.01.2012–**01.01.2027**); als Distributor dient der alte Tizen-Signer von 2012.
- free-my-tv #597 (Dez. 2026, UE49MU6179, 2017, Tizen 3.0): Ein Paket mit Zertifikat aus
  `certificate-generator` **0.1.4** (alte Kette `Tizen Developers Root`) installiert und läuft;
  dasselbe Paket mit **0.1.5** (neue Kette `Tizen Developers Root Class`) scheitert mit
  `install failed[118]` nach ~1 s (`installing[22]`). Der Distributor war dort seit 2022
  abgelaufen und wurde trotzdem akzeptiert.

**Folge:** Auf dem UE55M6399 in Apps2Samsung **Tizen certificate** wählen, nicht Samsung
certificate. Die alte Tizen-CA läuft am **01.01.2027** ab; ob der TV das Ablaufdatum prüft, ist
offen (free-my-tv #597 testet das nach dem 1. Januar). Also jetzt installieren.

Einschränkung: Aus deinem Protokoll ist nicht ablesbar, welche Zertifikatsart eingestellt war
(„Authorizing device“ ist bei Tizen ≤ 4.0 der Geräteprofil-Schritt und kommt bei beiden vor). Die
Empfehlung „Tizen certificate“ ist die einzige heute noch mögliche Signatur, die 2017er-Sets laut
Quellen annehmen.

## 5. Ursache 3 (falls danach `installing[…]` erscheint und 118 bleibt): Speicher / Uhrzeit

- jellyfin-tizen #243 (UE58MU6125, 2017, Tizen 3.0): Mit 59 MB frei zeigte das Protokoll
  `installing[8…22]`, dann `install failed[118]` nach 12 s. Nach Freiräumen auf ~236 MB und
  erneutem Installieren klappte es; ein anderer Nutzer nennt ~250 MB als Schwelle. Auf 2017er-TVs
  belegen vorinstallierte Apps viel Platz; nicht benötigte Apps entfernen (Apps-Liste → App halten →
  Entfernen).
- Zertifikatsprüfung: Datum und Uhrzeit des TVs müssen stimmen, der TV muss online sein
  (`[118, -12]` „not valid yet“/„expired“/„invalid format“).
- TizenBrew #239 (UE32M5500, 2017) zeigt, dass es auch Fälle gibt, die trotz korrekter ID (10
  Zeichen), Partner-Zertifikat und 300 MB frei mit 118 scheitern. Das ist die ehrliche Restunsicherheit.

## 6. Was am 25.12.2026 geändert und gebaut wurde

- `roomdeck/tv/config.xml`: Paket `roomdecktv`, App-ID `roomdecktv.home`, Version 3.1.2.
- `roomdeck/music/tv/config.xml`: Paket `roomdeckmt`, App-ID `roomdeckmt.home`, Version 1.4.2.
- Hilfe-/TV-Texte in RoomDeck 3.1.2 und RoomDeck Music 1.4.2 auf die neue Ursache und die
  Zertifikatsart umgeschrieben.
- Neue Artefakte (signiert mit dem RoomDeck-Schlüssel, Signer `1ac986fe…f019b66`):
  `RoomDeck-TV-3.1.2.wgt`, `RoomDeck-3.1.2.apk` (versionCode 13),
  `RoomDeck-Music-TV-1.4.2.wgt`, `RoomDeck-Music-1.4.2.apk` (versionCode 9, enthält die neue WGT).
  RoomDeck Studio 4.2.0 bleibt unverändert.

## 7. So installieren (Apps2Samsung v3.3.3-beta, aktuell vom 23.12.2026)

1. **Einstellungen → Installieren → Signierung → „Tizen certificate“** wählen (die deutsche
   Übersetzung fehlt teilweise, der Eintrag heißt ggf. englisch „Tizen certificate“). Stufe
   „Automatisch“ stehen lassen.
2. Auf dem App-Blatt **„Unter neuer Paket-ID installieren“ ausschalten** (die alten gemerkten
   Umbenennungen betreffen `roomdecktv3`; die neuen IDs sind andere Namen).
3. Alte Kopien am TV löschen, falls vorhanden (Apps → App halten → Entfernen).
4. `RoomDeck-TV-3.1.2.wgt` und `RoomDeck-Music-TV-1.4.2.wgt` installieren (bei der Musik auch
   direkt über TV-Schritt der App 1.4.2). Der TV muss online sein, Datum/Uhrzeit korrekt.
5. **Protokoll prüfen:** Es muss `app_id[roomdecktv.home]` bzw. `app_id[roomdeckmt.home]` zeigen.
   Danach sollten `installing[8] … installing[100]` und `install completed` folgen.
   - `app_id[roomdecktv3.home]` / `roomdeckmusictv3.home` / Zufalls-ID → noch die alte WGT.
   - 118 ohne `installing[…]` → weitere Details nötig (Protokoll, TV-Softwarestand, Zertifikatstyp).
   - 118 **nach** `installing[…]` → Speicher freiräumen (~250 MB), TV-Zeit prüfen, alte Kopie
     löschen.

## 8. Quellen

- Apps2Samsung-Quellcode (Branch `beta`, Stand 25.12.2026): `Core/Packaging/PackageIdRewriter.cs`
  (Zeile 72: `RandomId(oldPackageId.Length)`), `Core/Install/PackageIdCollision.cs` (`IdLength = 10`),
  `Core/Sdb/TizenInstallDiagnostics.cs` (118-Behandlung), `Core/Certificate/TizenSdk/` (alte CA).
- Tizen Docs, Config Editor: „Tizen package ID … consisting of 10 characters (0~9, a~z, A~Z)“ –
  https://docs.tizen.org/application/tizen-studio/web-tools/config-editor
- Device.io: Tizen-.wgt-Paket-IDs, 10 Zeichen, sonst `install failed[118, -19], reason: Parsing error` –
  https://docs.device.io/essentials/cli/upload
- AscendedStarr/samsung-tv-iptv-guide (docs/07, docs/11, reference/error-codes.md): 10-Zeichen-Regel,
  Fehlercode-Tabelle – https://github.com/AscendedStarr/samsung-tv-iptv-guide
- Samsung Developer FAQ Q24 (Error 118) – https://developer.samsung.com/smarttv/develop/faq/application-testing.html
- jellyfin-tizen #243 (UE58MU6125, Tizen 3.0, 118, Speicher) – https://github.com/jellyfin/jellyfin-tizen/issues/243
- TizenBrew #239 (UE32M5500, Tizen 3.0, 118 trotz Partner-Signatur) – https://github.com/reisxd/TizenBrew/issues/239
- free-my-tv #597 (2017er UE49MU6179, alter vs. neuer Tizen-Root, CA-Ablauf 01.01.2027) –
  https://github.com/simbasjungles/free-my-tv/issues/597
- Samsung/Tizen.Issues #92 (Root-CA-Wechsel, alte Samsung-CA-Server abgeschaltet) –
  https://github.com/Samsung/Tizen.Issues/issues/92
- Apps2Samsung-Releases (v3.3.3-beta, 23.12.2026; v3.2.0 Tizen-Zertifikat) –
  https://github.com/Apps2Samsung/Apps2Samsung/releases
- Apps2Samsung Wiki FAQ (Samsung- vs. Tizen-Zertifikat) – https://github.com/Apps2Samsung/Apps2Samsung/wiki/FAQ

## 9. Grenzen dieser Untersuchung

- Kein Fernseher und kein Handy in der Sandbox: Der Zusammenhang „11/16 Zeichen → nacktes 118 in
  0,4 s“ ist aus deinem Protokoll, Tizen-Doku, Apps2Samsung-Quellcode und Vergleichsfällen
  abgeleitet, aber nicht auf deinem Gerät reproduziert.
- Die Root-CA-Aussage stützt sich auf Samsung-Aussagen und einen 2017er-Testfall (UE49MU6179),
  nicht auf einen Test mit dem UE55M6399.
- Ob Tizen 3.0 das Ablaufdatum der alten CA ab 01.01.2027 prüft, ist unbekannt.
- TizenBrew #239 zeigt einen ungelösten 118-Fall auf einem anderen 2017er-Tizen-3.0-Gerät; eine
  Garantie gibt es daher nicht.
