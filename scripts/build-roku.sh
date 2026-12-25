#!/usr/bin/env bash
# Builds the RoomDeck TV Roku channel package (dist/RoomDeck-TV-Roku-<version>.zip) from roku/ + tv/.
# The zip holds manifest at its root (Roku channel package); install it on the Roku TV in developer mode:
#   TV home -> Home x3, Up x2, Right, Left, Right, Left, Right -> Developer Settings -> Enable installer and
#   restart -> password -> open http://<roku address> -> user "rokudev" -> Development Application Installer
#   -> Upload -> the zip -> Install.
# The room design (room "Lounge") comes from roomdeck/roku/room/room.json (from RoomDeck Studio 5.2.0:
#   design JSON for RoomDeck TV 3.4.0, plus app list of the Roku). --apps-from <roku address> reads the
#   installed apps from a Roku over its ECP port 8060 (optional; the room.json snapshot is used if not).
# Tests: node scratch/roku-check.js (zip content + brs-engine simulator with remote keys).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
VERSION="$(python3 - <<'PY'
import re
m = open('roku/manifest').read()
n = {k: re.search(r'^' + k + r'=(\d+)', m, re.M).group(1) for k in ('major_version', 'minor_version', 'build_version')}
print('%d.%d.%d' % (int(n['major_version']), int(n['minor_version']), int(n['build_version'])))
PY
)"
DIST="$ROOT/dist"
OUT="$DIST/RoomDeck-TV-Roku-$VERSION.zip"
ROOM_JSON=""
if [ "${1:-}" = "--apps-from" ] && [ -n "${2:-}" ]; then
  # Snapshot of the Roku's installed channels (ECP 8060, query/apps): merged into room.json as "apps".
  # A Roku stops answering ECP for other devices when "Control by mobile apps" is limited (403).
  SNAP="$(curl -fsS --max-time 8 "http://$2:8060/query/apps" 2>/dev/null || true)"
  if [ -z "$SNAP" ]; then echo "note: no app list from $2:8060 (TV off, other network or Control by mobile apps limited) - room.json snapshot is used" >&2; else
    ROOM_JSON="$SNAP" python3 - "$ROOT/roku/room/room.json" <<'PY2'
import json, os, sys, xml.etree.ElementTree as ET
p = sys.argv[1]
room = json.load(open(p, encoding='utf-8'))
try:
    root = ET.fromstring(os.environ['ROOM_JSON'])
    apps = [{'id': (a.get('id') or '').strip(), 'title': (a.text or '').strip()} for a in root.findall('app')]
    apps = [a for a in apps if a['id'] and a['id'] != 'dev']
    if apps:
        room['apps'] = apps
        json.dump(room, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
        print('apps from Roku: %d' % len(apps))
except Exception as e:
    print('note: app list from the Roku not readable: %s' % e, file=sys.stderr)
PY2
  fi
fi
mkdir -p "$DIST"
rm -f "$OUT"
python3 - "$ROOT" "$OUT" <<'PY'
import json, os, sys, zipfile, io

root, out = sys.argv[1], sys.argv[2]
roku = os.path.join(root, 'roku')
required = ['roku/manifest', 'roku/source/main.brs', 'roku/components/Main.xml', 'roku/components/Main.brs',
            'roku/room/room.json', 'roku/components/Background.xml', 'roku/components/Background.brs']
for rel in required:
    if not os.path.isfile(os.path.join(root, rel)):
        sys.exit('Missing Roku file: ' + rel)

room_path = os.path.join(root, 'roku/room/room.json')
if not os.path.isfile(room_path):
    sys.exit('Missing Roku file: roku/room/room.json (copy roku/room/room.example.json and edit it)')
room = json.load(open(room_path, encoding='utf-8'))
# sanity: the room design must be valid JSON with tiles/text
if not isinstance(room.get('design'), dict) or not isinstance(room['design'].get('tiles'), list):
    sys.exit('roku/room/room.json: design.tiles missing')

# ---- pictures (pure Python, no Pillow): bg-blobs.png (preset ovals), rd-logo.png (RD mark), icons/*.png ----
def write_png(path, w, h, rgba):
    import struct, zlib
    def chunk(t, d):
        c = struct.pack(">I", len(d)) + t + d
        return c + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    raw = b"".join(b"\x00" + bytes(rgba[y*w*4:(y+1)*w*4]) for y in range(h))
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)) \
        + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    open(path, "wb").write(png)

def col(c, a=1.0):
    # "0xAARRGGBB" (Roku colour order) or "#RRGGBB" -> (r, g, b, a)
    if isinstance(c, str) and c.startswith("0x") and len(c) >= 10:
        v = int(c[2:], 16)
        return ((v >> 24) & 255, (v >> 16) & 255, (v >> 8) & 255, (v & 255) / 255.0 * a)
    if isinstance(c, str) and c.startswith("#") and len(c) == 7:
        return (int(c[1:3], 16), int(c[3:5], 16), int(c[5:7], 16), a)
    return (255, 255, 255, a)

img_dir = os.path.join(roku, "images")
os.makedirs(img_dir, exist_ok=True)
os.makedirs(os.path.join(img_dir, "icons"), exist_ok=True)
# background blobs 480x270 (shown at 1920x1080 by the Poster): soft ovals + vertical shade
bw, bh = 480, 270
design = room.get("design") or {}
m = __import__("re").match(r"^preset:([a-z]+)$", str(design.get("bg") or "preset:aurora"))
pre = ((room.get("backgrounds") or {}).get(m.group(1)) if m else None) or {}
base = col(pre.get("color") or "#05060E")
blobs = pre.get("blobs") or []
buf = bytearray(bw * bh * 4)
for y in range(bh):
    fy = y / bh
    for x in range(bw):
        fx = x / bw
        r, g, b = base[0], base[1], base[2]
        for (cx, cy, rad, cc) in blobs:
            br, bg_, bb, ba = col(cc)
            # colours in room.json are "0xAARRGGBB" (Roku order): alpha first, then red, green, blue
            d2 = ((fx - cx) ** 2 + ((fy - cy) * bh / bw) ** 2) / (rad * rad)
            t = max(0.0, 1.0 - d2) ** 1.6 * ba * 0.9
            if t > 0:
                r = r + (br - r) * t
                g = g + (bg_ - g) * t
                b = b + (bb - b) * t
        i = (y * bw + x) * 4
        buf[i] = int(max(0, min(255, r)))
        buf[i + 1] = int(max(0, min(255, g)))
        buf[i + 2] = int(max(0, min(255, b)))
        buf[i + 3] = 255
blobs_png = os.path.join(img_dir, "bg-blobs.png")
write_png(blobs_png, bw, bh, buf)

# RD mark: rounded square with white letters "RD" drawn from simple strokes (2x2 grid, 64x64)
def rd_logo(path, n=64):
    px = bytearray(n * n * 4)
    def put(x, y, al):
        if 0 <= x < n and 0 <= y < n:
            i = (y * n + x) * 4
            a = al
            px[i] = int(px[i] * (1 - a) + 255 * a); px[i+1] = int(px[i+1] * (1 - a) + 255 * a); px[i+2] = int(px[i+2] * (1 - a) + 255 * a)
            px[i+3] = max(px[i+3], int(255 * a))
    for y in range(n):
        for x in range(n):
            dx = min(x, n - 1 - x); dy = min(y, n - 1 - y)
            if dx < 6 or dy < 6:
                rr = 6
                if dx < rr and dy < rr and (rr - dx) ** 2 + (rr - dy) ** 2 > rr * rr:
                    continue
                i = (y * n + x) * 4
                px[i:i + 4] = bytes((255, 255, 255, 230))
    # "R": vertical bar + bowl + leg; "D": vertical bar + bowl (thick strokes)
    def bar(x0, y0, x1, y1):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                put(x, y, 0.95)
    bar(12, 16, 15, 48)      # R left
    bar(12, 16, 26, 19)      # R top
    bar(12, 29, 26, 32)      # R middle
    bar(23, 16, 26, 32)      # R bowl right
    bar(22, 31, 30, 48)      # R leg
    bar(36, 16, 39, 48)      # D left
    bar(36, 16, 46, 19)      # D top
    bar(36, 45, 46, 48)      # D bottom
    bar(44, 16, 50, 48)      # D right
    write_png(path, n, n, px)
rd_logo(os.path.join(img_dir, "rd-logo.png"))

# tile icons 112x112 (RGBA, transparent background): simple white strokes on a coloured rounded square
# (the colour comes from the tile's iconColor in Tile.brs... kept white on transparent so the glass card
# colour shows through; the tile colour is the card tint). One picture per icon name used in Tile.xml.
def icon_png(path, kind, n=112):
    px = bytearray(n * n * 4)
    def put(x, y, r, g, b, a=1.0):
        if 0 <= x < n and 0 <= y < n and a > 0:
            i = (y * n + x) * 4
            oa = px[i+3] / 255.0
            na = a + oa * (1 - a)
            if na > 0:
                px[i] = int((r * a + px[i] * oa * (1 - a)) / na)
                px[i+1] = int((g * a + px[i+1] * oa * (1 - a)) / na)
                px[i+2] = int((b * a + px[i+2] * oa * (1 - a)) / na)
                px[i+3] = int(255 * na)
    def rect(x0, y0, x1, y1, c=(255, 255, 255), a=0.95):
        for y in range(int(y0), int(y1) + 1):
            for x in range(int(x0), int(x1) + 1):
                put(x, y, c[0], c[1], c[2], a)
    def disc(cx, cy, r, c=(255, 255, 255), a=0.95):
        for y in range(int(cy - r), int(cy + r) + 1):
            for x in range(int(cx - r), int(cx + r) + 1):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                    put(x, y, c[0], c[1], c[2], a)
    def ring(cx, cy, r0, r1, c=(255, 255, 255), a=0.95):
        for y in range(int(cy - r1), int(cy + r1) + 1):
            for x in range(int(cx - r1), int(cx + r1) + 1):
                d = (x - cx) ** 2 + (y - cy) ** 2
                if r0 * r0 <= d <= r1 * r1:
                    put(x, y, c[0], c[1], c[2], a)
    if kind == "youtube":
        # play badge: rounded rectangle with a triangle in the hole
        for y in range(30, 82):
            for x in range(16, 96):
                dx = min(x - 16, 95 - x); dy = min(y - 30, 81 - y)
                if dx < 10 and dy < 10 and (10 - dx) ** 2 + (10 - dy) ** 2 > 100:
                    continue
                tri = (x >= 44 and x <= 76) and abs(y - 56) <= (76 - x) * 0.59
                if tri:
                    put(x, y, 20, 20, 24, 1.0)
                else:
                    put(x, y, 255, 255, 255, 0.92)
    elif kind == "netflix":
        rect(26, 22, 37, 90); rect(75, 22, 86, 90)
        for k in range(0, 72):
            rect(30 + k * 0.76, 20 + k, 42 + k * 0.76, 34 + k)
    elif kind == "prime":
        ring(56, 48, 14, 20)
        rect(34, 78, 78, 83)
    elif kind == "disney":
        rect(24, 36, 88, 76); ring(56, 56, 8, 14)
    elif kind == "appletv":
        disc(66, 40, 9); disc(50, 60, 17); disc(50, 60, 8, c=(30, 30, 34), a=1.0); rect(46, 74, 54, 92)
    elif kind == "browser":
        ring(56, 56, 30, 36); ring(56, 56, 18, 22)
        rect(26, 54, 86, 58)
    elif kind == "music":
        disc(44, 80, 12); disc(78, 72, 12)
        rect(52, 30, 58, 80); rect(84, 24, 90, 72); rect(52, 24, 90, 32)
    elif kind == "game":
        # controller: rounded body with a cross and two round buttons cut out
        for y in range(38, 78):
            for x in range(16, 96):
                dx = min(x - 16, 95 - x); dy = min(y - 38, 77 - y)
                if dx < 12 and dy < 12 and (12 - dx) ** 2 + (12 - dy) ** 2 > 144:
                    continue
                hole = (32 <= x <= 46 and 54 <= y <= 60) or (36 <= x <= 42 and 50 <= y <= 64) or (72 <= x <= 80 and 52 <= y <= 60 and (x - 76) ** 2 + (y - 56) ** 2 <= 16) or (82 <= x <= 90 and 62 <= y <= 70 and (x - 86) ** 2 + (y - 66) ** 2 <= 16)
                put(x, y, 20, 20, 24, 1.0) if hole else put(x, y, 255, 255, 255, 0.95)
    elif kind == "settings":
        ring(56, 56, 18, 30)
        for k in range(8):
            import math
            ang = k * math.pi / 4
            cx, cy = 56 + 38 * math.cos(ang), 56 + 38 * math.sin(ang)
            disc(cx, cy, 6)
        disc(56, 56, 14, c=(40, 40, 46), a=1.0)
    elif kind == "archivetune":
        disc(56, 56, 30); disc(56, 56, 22, c=(60, 40, 120), a=1.0); disc(56, 56, 6)
    elif kind == "rd":
        # RoomDeck RD mark: rounded square frame + R and D strokes (same as rd-logo.png)
        for y in range(n):
            for x in range(n):
                dx = min(x, n - 1 - x); dy = min(y, n - 1 - y)
                if dx < 7 or dy < 7:
                    rr = 7
                    if dx < rr and dy < rr and (rr - dx) ** 2 + (rr - dy) ** 2 > rr * rr:
                        continue
                    put(x, y, 255, 255, 255, 0.9)
        def bar(x0, y0, x1, y1):
            rect(x0, y0, x1, y1)
        bar(22, 28, 27, 84); bar(22, 28, 46, 33); bar(22, 51, 46, 56); bar(41, 28, 46, 56); bar(39, 54, 53, 84)
        bar(64, 28, 69, 84); bar(64, 28, 82, 33); bar(64, 79, 82, 84); bar(78, 28, 88, 84)
    else:
        # unknown name: first letter is shown as a Label; keep a plain disc
        disc(56, 56, 26)
    write_png(path, n, n, px)

for name in ['youtube', 'netflix', 'prime', 'disney', 'appletv', 'browser', 'music', 'game', 'settings', 'archivetune', 'rd', 'default']:
    icon_png(os.path.join(img_dir, 'icons', name + '.png'), name)

def add(z, arc, data):
    info = zipfile.ZipInfo(arc, (2026, 12, 25, 0, 0, 0))
    info.compress_type = zipfile.ZIP_DEFLATED
    info.external_attr = 0o644 << 16
    z.writestr(info, data)

with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    names = []
    # manifest at the root
    add(z, 'manifest', open(os.path.join(roku, 'manifest'), 'rb').read()); names.append('manifest')
    # BrightScript + XML components (room.json goes to room/)
    for b, dirs, fs in os.walk(roku):
        dirs[:] = sorted(d for d in dirs if not d.startswith('.'))
        for n in sorted(fs):
            if n.startswith('.'):
                continue
            full = os.path.join(b, n)
            rel = os.path.relpath(full, roku).replace(os.sep, '/')
            if rel in ('manifest',) or rel.startswith('room/'):
                continue
            add(z, rel, open(full, 'rb').read()); names.append(rel)
    add(z, 'room/room.json', json.dumps(room, ensure_ascii=False).encode('utf-8')); names.append('room/room.json')
with zipfile.ZipFile(out) as z:
    assert 'manifest' in z.namelist()
    bad = z.testzip()
    if bad:
        sys.exit('Corrupt entry: ' + bad)
    print('Roku zip entries: ' + ', '.join(z.namelist()))
size = os.path.getsize(out)
if size > 4 * 1024 * 1024:
    sys.exit('Roku channel package too big: %d bytes (limit 4 MB)' % size)
print('size', size)
PY

echo "SHA-256: $(sha256sum "$OUT" | awk '{print $1}')"
ls -lh "$OUT"
