#!/usr/bin/env bash
# Builds the RoomDeck TV Tizen widget (.wgt) from tv/ – a plain ZIP with config.xml at its root.
# Apps2Samsung signs the package on the TV; no certificate is needed here.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

VERSION="${TV_VERSION:-$(python3 -c "import re; m = re.search(r'<widget[^>]*?\\bversion=\"([^\"]+)\"', open('tv/config.xml').read()); print(m.group(1) if m else '')")}"
if [ -z "$VERSION" ]; then echo "Could not read version from tv/config.xml" >&2; exit 1; fi
DIST="$ROOT/dist"
WGT="$DIST/RoomDeck-TV-$VERSION.wgt"
mkdir -p "$DIST"
rm -f "$WGT"

python3 - "$ROOT/tv" "$WGT" <<'PY'
import os, sys, zipfile

src, out = sys.argv[1], sys.argv[2]
required = ["config.xml", "index.html", "icon.png", "css/tv.css", "js/tv.js"]
for rel in required:
    if not os.path.isfile(os.path.join(src, rel)):
        sys.exit("Missing TV file: " + rel)

files = []
for base, dirs, names in os.walk(src):
    dirs[:] = sorted(d for d in dirs if not d.startswith("."))
    for n in sorted(names):
        if n.startswith("."):
            continue
        full = os.path.join(base, n)
        files.append((full, os.path.relpath(full, src).replace(os.sep, "/")))

with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for full, rel in sorted(files, key=lambda p: p[1]):
        info = zipfile.ZipInfo(rel, (2026, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        with open(full, "rb") as f:
            z.writestr(info, f.read())

with zipfile.ZipFile(out) as z:
    names = z.namelist()
    assert "config.xml" in names and "index.html" in names, "config.xml must sit at the ZIP root"
    bad = z.testzip()
    if bad:
        sys.exit("Corrupt entry: " + bad)
    print("WGT entries: " + ", ".join(names))
PY

echo "SHA-256: $(sha256sum "$WGT" | awk '{print $1}')"
ls -lh "$WGT"
