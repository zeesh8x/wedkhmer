"""Generates the original sample artwork used where real photographs will go.
Procedural silk and frangipani renders: no third-party imagery, no real people."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "frontend" / "public" / "samples"
PALETTES = {
    "wine": ("#1c070f", "#6a2539", "#e7b8a0"), "red": ("#2c0808", "#8d2420", "#f0bd8a"),
    "sand": ("#5a3d28", "#bb9368", "#fbe9c9"), "ivory": ("#a89782", "#e3d7c4", "#fffdf6"),
    "night": ("#05060c", "#222a45", "#8f9cc4"), "emerald": ("#03140f", "#14493c", "#a9d1b4"),
    "blush": ("#8a525c", "#d79a9d", "#fff0e8"), "sage": ("#465445", "#93a58a", "#f2f4e2"),
}

def rgb(h): return np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], float)

def silk(name, w, h, seed):
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:h, 0:w] / max(w, h)
    u, v = x.copy(), y.copy()
    for _ in range(4):
        a, f, p = rng.uniform(.03, .09), rng.uniform(3, 7), rng.uniform(0, 6)
        u, v = u + a * np.sin(f * v + p), v + a * np.cos(f * u + p * 1.7)
    height = (np.sin(11 * u + 5 * v) * .6 + np.sin(5 * u - 9 * v + 2) * .4 + np.sin(23 * u + 3 * v) * .12)
    gy, gx = np.gradient(height)
    s = max(w, h) / 14
    n = np.dstack([-gx * s, -gy * s, np.ones_like(height)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    light = np.array([-.55, -.45, .7]); light /= np.linalg.norm(light)
    d = np.clip(n @ light, 0, 1)
    spec = np.clip(n @ light, 0, 1) ** 14
    dark, mid, hi = (rgb(c) for c in PALETTES[name])
    img = dark + (mid - dark) * np.clip(d * 1.35, 0, 1)[..., None]
    img += (hi - mid) * (spec * .75)[..., None]
    vign = 1 - .45 * (((x / x.max() - .5) ** 2 + (y / y.max() - .5) ** 2) * 1.6)
    img *= vign[..., None]
    img += rng.normal(0, 2.2, (h, w, 1))
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))

def flower(size, angle):
    S = size * 3
    layer = Image.new("RGBA", (S, S))
    for i in range(5):
        yy, xx = np.mgrid[0:S, 0:S] - S / 2
        th = np.radians(angle + i * 72)
        a = xx * np.cos(th) + yy * np.sin(th); b = -xx * np.sin(th) + yy * np.cos(th)
        r = S * .25
        m = ((a - r * .9) / r) ** 2 + (b / (r * .62 * np.clip(.35 + a / (r * 1.6), .1, 1.15))) ** 2
        alpha = np.clip((1 - m) * 14, 0, 1)
        t = np.clip(np.hypot(a, b) / (r * 1.5), 0, 1)[..., None]
        col = np.array([232, 170, 58.]) * (1 - t) + np.array([255, 250, 238.]) * t
        col *= (1 - .13 * np.clip(b / r, -1, 1))[..., None]
        petal = Image.fromarray(np.dstack([np.clip(col, 0, 255), alpha * 255]).astype(np.uint8), "RGBA")
        layer.alpha_composite(petal)
    return layer.resize((size, size), Image.LANCZOS)

def place(img, size, pos, angle, blur=0):
    f = flower(size, angle)
    sh = Image.new("RGBA", img.size)
    black = Image.new("RGBA", f.size, (10, 0, 0, 0)); black.putalpha(f.getchannel("A").point(lambda a: int(a * .45)))
    sh.paste(black, (pos[0] + size // 12, pos[1] + size // 8), black)
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(size / 16)))
    top = Image.new("RGBA", img.size); top.paste(f, pos, f)
    img.alpha_composite(top.filter(ImageFilter.GaussianBlur(blur)) if blur else top)

def rings(img, cx, cy, r):
    S = 3
    layer = Image.new("RGBA", (img.width * S, img.height * S)); d = ImageDraw.Draw(layer)
    for dx, dy in ((-.55, 0), (.55, .22)):
        for k in range(16, 0, -1):
            t = k / 16
            c = tuple(int(a + (b - a) * (1 - t)) for a, b in zip((105, 72, 28), (255, 236, 176)))
            ox, oy = (cx + dx * r) * S, (cy + dy * r) * S
            d.ellipse([ox - r * S, oy - r * .78 * S - (16 - k), ox + r * S, oy + r * .78 * S - (16 - k)], outline=c, width=max(2, int(r * .13 * S * t)))
    layer = layer.resize(img.size, Image.LANCZOS)
    sh = Image.new("RGBA", img.size); sh.putalpha(layer.getchannel("A").point(lambda a: int(a * .5)))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(r * .12)), (int(r * .15), int(r * .25)))
    img.alpha_composite(layer)

def make(file, pal, w, h, seed, flowers=(), ring=None):
    img = silk(pal, w, h, seed).convert("RGBA")
    for fx, fy, fs, a, bl in flowers:
        place(img, int(fs * w), (int(fx * w), int(fy * h)), a, bl)
    if ring: rings(img, ring[0] * w, ring[1] * h, ring[2] * w)
    img.convert("RGB").save(OUT / file, quality=84)

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    corner = [(-.08, -.04, .42, 12, 3), (.62, .70, .38, 40, 0), (.40, .80, .27, 8, 0), (.74, .57, .21, 66, 1)]
    make("hero.jpg", "wine", 1100, 1400, 7, corner, (.43, .50, .13))
    for i, p in enumerate(PALETTES):
        make(f"silk-{p}.jpg", p, 800, 1000, 20 + i, corner, (.46, .45, .12))
    make("portrait-bride.jpg", "blush", 700, 900, 3, [(.2, .28, .62, 20, 0), (.55, .55, .3, 50, 1)])
    make("portrait-groom.jpg", "night", 700, 900, 9, [(.24, .3, .52, 54, 0)])
    make("gallery-1.jpg", "ivory", 900, 700, 5, [(.06, .45, .3, 5, 0), (.27, .62, .2, 30, 0)], (.65, .45, .12))
    make("gallery-2.jpg", "red", 900, 700, 11, [(.5, .2, .35, 25, 0), (.32, .5, .24, 70, 0)])
    make("gallery-3.jpg", "emerald", 900, 700, 13, [(.15, .15, .28, 44, 1), (.58, .52, .33, 15, 0)])
