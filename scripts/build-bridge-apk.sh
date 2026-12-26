#!/usr/bin/env bash
# Build RoomDeck Studio (same package as the old Bridge) without Gradle: aapt2 -> javac -> d8 -> zipalign -> apksigner.
# Needs JDK 17+ and Android SDK platform 35 + build-tools 35.0.0.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

VERSION_NAME="${VERSION_NAME:-5.10.0}"
VERSION_CODE="${VERSION_CODE:-20}"
MIN_SDK="${MIN_SDK:-26}"
TARGET_SDK="${TARGET_SDK:-35}"
BUILD_TOOLS_VERSION="${BUILD_TOOLS_VERSION:-35.0.0}"
PLATFORM="${PLATFORM:-android-35}"
SRC="bridge/src/main"

# Toolchain discovery: environment first, then the workspace helper folder.
if [ -z "${JAVA_HOME:-}" ] && [ -x "$ROOT/../.toolchain/jdk/bin/java" ]; then
  export JAVA_HOME="$ROOT/../.toolchain/jdk"
fi
if [ -z "${ANDROID_HOME:-}" ]; then
  if [ -n "${ANDROID_SDK_ROOT:-}" ]; then
    export ANDROID_HOME="$ANDROID_SDK_ROOT"
  elif [ -d "$ROOT/../.toolchain/android-sdk/platforms/$PLATFORM" ]; then
    export ANDROID_HOME="$ROOT/../.toolchain/android-sdk"
  elif [ -d "$HOME/Android/Sdk/platforms/$PLATFORM" ]; then
    export ANDROID_HOME="$HOME/Android/Sdk"
  fi
fi
if [ -z "${ANDROID_HOME:-}" ] || [ ! -d "$ANDROID_HOME/platforms/$PLATFORM" ]; then
  echo "Android SDK platform $PLATFORM not found. Set ANDROID_HOME." >&2
  exit 1
fi
if [ -n "${JAVA_HOME:-}" ]; then export PATH="$JAVA_HOME/bin:$PATH"; fi

BT="$ANDROID_HOME/build-tools/$BUILD_TOOLS_VERSION"
ANDROID_JAR="$ANDROID_HOME/platforms/$PLATFORM/android.jar"
for tool in aapt2 d8 zipalign apksigner; do
  if [ ! -x "$BT/$tool" ]; then echo "Missing build tool: $BT/$tool" >&2; exit 1; fi
done
if ! command -v javac >/dev/null 2>&1; then echo "javac not found. Install JDK 17." >&2; exit 1; fi

BUILD="$ROOT/build-bridge"
DIST="$ROOT/dist"
rm -rf "$BUILD"
mkdir -p "$BUILD/gen" "$BUILD/classes" "$BUILD/dex" "$DIST"

# The Studio web UI uses the Inter font that also ships with RoomDeck; copy it in when missing
# (the font binary is not tracked twice in git).
FONT="$SRC/assets/www/fonts/inter.woff2"
if [ ! -f "$FONT" ] && [ -f "$ROOT/app/src/main/assets/www/fonts/inter-latin-wght.woff2" ]; then
  mkdir -p "$(dirname "$FONT")"
  cp "$ROOT/app/src/main/assets/www/fonts/inter-latin-wght.woff2" "$FONT"
fi

# Launcher icons are generated from scripts/make-icons.py (Pillow); only build them when missing.
if [ ! -f "$SRC/res/mipmap-xxxhdpi/ic_launcher.png" ] && [ -f "$ROOT/scripts/make-icons.py" ]; then
  python3 "$ROOT/scripts/make-icons.py" || true
fi

echo "==> Compiling bridge resources"
"$BT/aapt2" compile --dir "$SRC/res" -o "$BUILD/res.zip"

echo "==> Linking bridge resources and assets"
"$BT/aapt2" link \
  -o "$BUILD/base.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$SRC/AndroidManifest.xml" \
  -A "$SRC/assets" \
  --java "$BUILD/gen" \
  --min-sdk-version "$MIN_SDK" \
  --target-sdk-version "$TARGET_SDK" \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION_NAME" \
  --auto-add-overlay \
  "$BUILD/res.zip"

echo "==> Compiling bridge Java"
find "$SRC/java" "$BUILD/gen" -name '*.java' > "$BUILD/sources.txt"
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options \
  -bootclasspath "$ANDROID_JAR" \
  -d "$BUILD/classes" @"$BUILD/sources.txt"

echo "==> Dexing bridge"
jar cf "$BUILD/classes.jar" -C "$BUILD/classes" .
"$BT/d8" --release --lib "$ANDROID_JAR" --min-api "$MIN_SDK" \
  --output "$BUILD/dex" "$BUILD/classes.jar"

echo "==> Packaging bridge"
cp "$BUILD/base.apk" "$BUILD/unsigned.apk"
(cd "$BUILD/dex" && zip -q -j "$BUILD/unsigned.apk" classes.dex)
"$BT/zipalign" -f -p 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"

KS="${ROOMDECK_KEYSTORE:-$ROOT/signing/roomdeck.keystore}"
KS_PASS="${ROOMDECK_KEYSTORE_PASS:-roomdeck}"
KEY_ALIAS="${ROOMDECK_KEY_ALIAS:-roomdeck}"
KEY_PASS="${ROOMDECK_KEY_PASS:-$KS_PASS}"
if [ ! -f "$KS" ]; then
  echo "Signing key not found at $KS (needed so updates keep the same signer)." >&2
  exit 1
fi

APK="$DIST/RoomDeck-Studio-$VERSION_NAME.apk"
echo "==> Signing $APK"
"$BT/apksigner" sign \
  --ks "$KS" --ks-key-alias "$KEY_ALIAS" \
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KEY_PASS" \
  --min-sdk-version "$MIN_SDK" \
  --out "$APK" "$BUILD/aligned.apk"
rm -f "$APK.idsig"

echo "==> Verifying Studio APK"
"$BT/apksigner" verify --verbose --print-certs "$APK" | sed -n '1,12p'
"$BT/aapt2" dump badging "$APK" | grep -E "^(package|sdkVersion|targetSdkVersion|application-label|launchable-activity)" | head -n 8
echo "SHA-256: $(sha256sum "$APK" | awk '{print $1}')"
ls -lh "$APK"
