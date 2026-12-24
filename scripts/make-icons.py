#!/usr/bin/env python3
"""Makes the RoomDeck glass app icons (TV 512px + Studio launcher densities) with Pillow.

    python3 scripts/make-icons.py
"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
S = 512
SS = 2  # supersampling factor


def find_font():
    candidates = [os.environ.get("ICON_FONT", ""), "/tmp/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "C:/Windows/Fonts/arialbd.ttf",
    ]
    for c in candidates:
        if c and os.path.isfile(c):
            return c
    # Not installed (e.g. a fresh CI runner): fetch DejaVu Sans Bold (free font) once.
    target = "/tmp/DejaVuSans-Bold.ttf"
    url = "https://raw.githubusercontent.com/matplotlib/matplotlib/main/lib/matplotlib/mpl-data/fonts/ttf/DejaVuSans-Bold.ttf"
    try:
        import urllib.request
        urllib.request.urlretrieve(url, target)
        if os.path.isfile(target) and os.path.getsize(target) > 100000:
            return target
    except Exception as e:
        raise SystemExit("No bold TrueType font found and download failed: " + str(e))
    raise SystemExit("No bold TrueType font found for the icon text")


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def gradient(size):
    """Diagonal night-blue gradient with blue / violet / cyan glows."""
    w = h = size
    base = Image.new("RGB", (w, h), (8, 12, 34))
    px = base.load()
    top, bot = (46, 66, 150), (8, 12, 34)
    for y in range(h):
        for x in range(w):
            t = (x + y) / float(w + h - 2)
            r, g, b = lerp(top, bot, t)
            px[x, y] = (r, g, b)
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for (cx, cy, rad, col) in [
        (0.22, 0.16, 0.62, (91, 134, 255, 210)),
        (0.88, 0.24, 0.55, (138, 99, 255, 185)),
        (0.55, 1.02, 0.55, (34, 211, 238, 120)),
    ]:
        gd.ellipse([(cx - rad) * w, (cy - rad) * h, (cx + rad) * w, (cy + rad) * h], fill=col)
    glow = glow.filter(ImageFilter.GaussianBlur(int(size * 0.11)))
    base = Image.alpha_composite(base.convert("RGBA"), glow)
    return base


def artwork(round_icon=False):
    w = S * SS
    img = gradient(w)

    # frosted glass panel (drawn on its own layer, then composited so the alpha really blends)
    panel = Image.new("RGBA", (w, w), (0, 0, 0, 0))
    pd = ImageDraw.Draw(panel)
    pad = int(w * 0.13)
    rad = int(w * 0.215)
    pd.rounded_rectangle([pad, pad, w - pad, w - pad], radius=rad,
                         fill=(255, 255, 255, 34), outline=(255, 255, 255, 135), width=max(2, int(w * 0.012)))
    pd.rounded_rectangle([pad + int(w * 0.035), pad + int(w * 0.035), w - pad - int(w * 0.035), pad + int(w * 0.2)],
                         radius=int(rad * 0.8), fill=(255, 255, 255, 34))
    img = Image.alpha_composite(img, panel)

    # soft drop shadow behind the letters
    font = ImageFont.truetype(find_font(), int(w * 0.33))
    text = "RD"
    d = ImageDraw.Draw(img)
    box = d.textbbox((0, 0), text, font=font)
    tw, th = box[2] - box[0], box[3] - box[1]
    tx = (w - tw) // 2 - box[0]
    ty = (w - th) // 2 - box[1] - int(w * 0.012)

    shadow = Image.new("RGBA", (w, w), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.text((tx, ty + int(w * 0.018)), text, font=font, fill=(4, 8, 28, 185))
    shadow = shadow.filter(ImageFilter.GaussianBlur(int(w * 0.016)))
    img = Image.alpha_composite(img, shadow)

    letters = Image.new("RGBA", (w, w), (0, 0, 0, 0))
    ImageDraw.Draw(letters).text((tx, ty), text, font=font, fill=(255, 255, 255, 255))
    img = Image.alpha_composite(img, letters)

    out = img.resize((S, S), Image.LANCZOS)
    if round_icon:
        mask = Image.new("L", (S * SS, S * SS), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, S * SS - 1, S * SS - 1], fill=255)
        mask = mask.resize((S, S), Image.LANCZOS)
        res = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        res.paste(out, (0, 0), mask)
        return res
    return out


def main():
    tv_icon = os.path.join(ROOT, "tv", "icon.png")
    os.makedirs(os.path.dirname(tv_icon), exist_ok=True)
    square = artwork(False)
    square.convert("RGB").save(tv_icon, "PNG")
    print("wrote", os.path.relpath(tv_icon, ROOT))

    round_art = artwork(True)
    res = os.path.join(ROOT, "bridge", "src", "main", "res")
    for folder, px in [("mipmap-mdpi", 48), ("mipmap-hdpi", 72), ("mipmap-xhdpi", 96),
                       ("mipmap-xxhdpi", 144), ("mipmap-xxxhdpi", 192)]:
        d = os.path.join(res, folder)
        os.makedirs(d, exist_ok=True)
        square.resize((px, px), Image.LANCZOS).convert("RGB").save(os.path.join(d, "ic_launcher.png"), "PNG")
        round_art.resize((px, px), Image.LANCZOS).save(os.path.join(d, "ic_launcher_round.png"), "PNG")
        print("wrote", folder, px)


if __name__ == "__main__":
    main()
