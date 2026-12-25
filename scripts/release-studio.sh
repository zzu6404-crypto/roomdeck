#!/usr/bin/env bash
# Publish a RoomDeck Studio update so the in-app updater finds it.
# Needs a GitHub token with write access to the repository: GH_TOKEN=... bash scripts/release-studio.sh
# The release tag is "v<studio version>" (e.g. v5.4.0) and gets the asset RoomDeck-Studio-<version>.apk.
# The app checks https://api.github.com/repos/zzu6404-crypto/roomdeck/releases/latest
# for the newest asset named RoomDeck-Studio-<version>.apk.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OWNER="zzu6404-crypto"; REPO="roomdeck"
: "${GH_TOKEN:?GH_TOKEN fehlt}"

VER="$(grep -o 'id="ver">[^<]*' "$ROOT/bridge/src/main/assets/www/index.html" | sed 's/.*>//')"
TAG="v$VER"
APK="$ROOT/dist/RoomDeck-Studio-$VER.apk"
WGT="$ROOT/dist/RoomDeck-TV-$(grep -o '<widget[^>]*version="[^"]*"' "$ROOT/tv/config.xml" | sed 's/.*version="//;s/"//').wgt"
[ -f "$APK" ] || { echo "Fehlt: $APK – erst scripts/build-bridge-apk.sh laufen lassen."; exit 1; }

echo "Release $TAG mit $(basename "$APK")"
if curl -fsSL -H "Authorization: Bearer $GH_TOKEN" "https://api.github.com/repos/$OWNER/$REPO/releases/tags/$TAG" > /dev/null 2>&1; then
  echo "Release $TAG existiert schon – nur Assets werden ergänzt."
  REL_ID="$(curl -fsSL -H "Authorization: Bearer $GH_TOKEN" "https://api.github.com/repos/$OWNER/$REPO/releases/tags/$TAG" | sed -n 's/.*"id": *\([0-9]*\),.*/\1/p' | head -1)"
else
  REL_ID="$(curl -fsSL -X POST -H "Authorization: Bearer $GH_TOKEN" -H "Accept: application/vnd.github+json" \
    "https://api.github.com/repos/$OWNER/$REPO/releases" \
    -d "{\"tag_name\":\"$TAG\",\"name\":\"RoomDeck Studio $VER\",\"body\":\"RoomDeck Studio $VER. In der App: Update verfügbar – willst du updaten?\",\"make_latest\":\"true\"}" \
    | sed -n 's/.*"id": *\([0-9]*\),.*/\1/p' | head -1)"
  [ -n "$REL_ID" ] || { echo "Release konnte nicht angelegt werden."; exit 1; }
fi

up() { # file mime
  local f="$1" mime="$2" name enc
  name="$(basename "$f")"
  enc="$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$name")"
  # replace an older asset with the same name, if any
  local old
  old="$(curl -fsSL -H "Authorization: Bearer $GH_TOKEN" "https://api.github.com/repos/$OWNER/$REPO/releases/tags/$TAG" | tr '{' '\n' | grep "\"name\": \"$name\"" -A3 | sed -n 's/.*"id": *\([0-9]*\),.*/\1/p' | head -1)"
  [ -n "$old" ] && curl -fsSL -X DELETE -H "Authorization: Bearer $GH_TOKEN" "https://api.github.com/repos/$OWNER/$REPO/releases/assets/$old" > /dev/null || true
  curl -fsSL -X POST -H "Authorization: Bearer $GH_TOKEN" -H "Content-Type: $mime" \
    --data-binary "@$f" "https://uploads.github.com/repos/$OWNER/$REPO/releases/$REL_ID/assets?name=$enc" \
    | grep -q '"browser_download_url"' && echo "  hochgeladen: $name"
}
up "$APK" "application/vnd.android.package-archive"
[ -f "$WGT" ] && up "$WGT" "application/octet-stream" || true
echo "Fertig: https://github.com/$OWNER/$REPO/releases/tag/$TAG"
