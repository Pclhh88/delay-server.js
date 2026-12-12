"""Bereitet die historischen Fotos und Papiertexturen für die Testszene vor.

Aufruf:  python3 -I tools/build_assets.py ROHORDNER
Ausgabe: public/img/*.png  (alle Quellen gemeinfrei/CC0, siehe public/img/QUELLEN.md)
"""
import sys, os, math, random
import numpy as np
from PIL import Image, ImageFilter, ImageOps, ImageDraw, ImageChops

RAW = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "img")
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)


def load(name):
    return Image.open(os.path.join(RAW, name)).convert("RGB")


def borbones_bw(im, black=0.02, white=0.995, gamma=1.0, sharpen=True, grain=6.0):
    """Schwarzweiß mit hartem Schwarzpunkt, wie die Fotos in Los Borbones."""
    g = ImageOps.grayscale(im)
    a = np.asarray(g).astype(np.float32) / 255.0
    lo, hi = np.quantile(a, black), np.quantile(a, white)
    a = np.clip((a - lo) / max(hi - lo, 1e-3), 0, 1) ** gamma
    out = Image.fromarray((a * 255).astype(np.uint8))
    if sharpen:
        out = out.filter(ImageFilter.UnsharpMask(radius=2.2, percent=120, threshold=2))
    if grain:
        n = rng.normal(0, grain, (out.height, out.width)).astype(np.float32)
        out = Image.fromarray(np.clip(np.asarray(out).astype(np.float32) + n, 0, 255).astype(np.uint8))
    return out


def jagged(n, amp, seed):
    """Zufällige Risskante: 1D-Profil mit grober und feiner Zackung."""
    r = np.random.default_rng(seed)
    coarse = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, 18), r.normal(0, amp, 18))
    fine = r.normal(0, amp * 0.35, n)
    fine = np.convolve(fine, np.ones(3) / 3, mode="same")
    return coarse + fine


def torn_mask(w, h, margin, amp, seed, edges="tblr"):
    """Alpha-Maske mit gerissenen Kanten (nur auf den angegebenen Seiten)."""
    m = np.zeros((h, w), np.float32)
    top = margin + (jagged(w, amp, seed) if "t" in edges else np.zeros(w))
    bot = h - margin - (jagged(w, amp, seed + 1) if "b" in edges else np.zeros(w))
    lef = margin + (jagged(h, amp, seed + 2) if "l" in edges else np.zeros(h))
    rig = w - margin - (jagged(h, amp, seed + 3) if "r" in edges else np.zeros(h))
    yy, xx = np.mgrid[0:h, 0:w]
    inside = (yy >= top[None, :]) & (yy <= bot[None, :]) & (xx >= lef[:, None]) & (xx <= rig[:, None])
    m[inside] = 1.0
    return m


def torn_print(photo, rim=14, amp=6, seed=1, edges="tblr", paper=(242, 238, 228)):
    """Foto auf Papier mit weißem, faserigem Rissrand und transparenter Umgebung."""
    pw, ph = photo.size
    pad = rim * 3
    W, H = pw + 2 * pad, ph + 2 * pad
    outer = torn_mask(W, H, pad - rim, amp, seed, edges)
    inner = torn_mask(W, H, pad, amp * 0.8, seed + 10, edges)
    canvas = np.zeros((H, W, 4), np.uint8)
    canvas[..., :3] = paper
    # Papierfasern im Rand
    fib = rng.normal(0, 7, (H, W))
    canvas[..., :3] = np.clip(canvas[..., :3].astype(np.float32) + fib[..., None], 0, 255).astype(np.uint8)
    canvas[..., 3] = (outer * 255).astype(np.uint8)
    rgba = Image.fromarray(canvas, "RGBA")
    ph_rgba = photo.convert("RGBA")
    ph_full = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ph_full.paste(ph_rgba, (pad, pad))
    m = Image.fromarray((inner * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    rgba.paste(ph_full, (0, 0), m)
    return rgba


def paper(w, h, rgb, fiber=5.0, seed=3, blotch=2.5):
    r = np.random.default_rng(seed)
    base = np.ones((h, w, 3), np.float32) * np.array(rgb, np.float32)
    big = Image.fromarray((r.random((h // 40 + 2, w // 40 + 2)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    base += (np.asarray(big, np.float32)[..., None] - 128) / 128 * blotch
    fine = r.normal(0, fiber, (h, w)).astype(np.float32)
    fine = np.asarray(Image.fromarray(np.clip(fine + 128, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7)), np.float32) - 128
    base += fine[..., None]
    # einzelne helle/dunkle Fasern
    img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img, "RGBA")
    for _ in range(int(w * h / 26000)):
        x, y = r.integers(0, w), r.integers(0, h)
        L = r.integers(6, 30); ang = r.random() * math.pi
        c = 255 if r.random() < 0.5 else 0
        d.line([(x, y), (x + L * math.cos(ang), y + L * math.sin(ang))], fill=(c, c, c, int(r.integers(10, 28))), width=1)
    return img


def save(img, name):
    p = os.path.join(OUT, name)
    img.save(p, optimize=True)
    print(name, img.size, os.path.getsize(p) // 1024, "KB")


# ---------- Papiere (Hintergründe) ----------
save(paper(1920, 1080, (227, 162, 26), seed=1), "paper_ocker.png")
save(paper(1920, 1080, (21, 19, 20), fiber=4, blotch=2, seed=2), "paper_schwarz.png")
save(paper(1920, 1080, (232, 228, 220), seed=3), "paper_weiss.png")
save(paper(1920, 1080, (215, 38, 61), seed=4), "paper_rot.png")
save(paper(1920, 1080, (11, 79, 156), seed=5), "paper_blau.png")

# ---------- Fotos ----------
# 1) Seilnetz-Panorama 1873 (stark ausgeblichen -> harte Tonwertkorrektur)
rope = load("DF1873_Colesberg_Kopje.jpg").crop((10, 20, 1905, 715))
rope_bw = borbones_bw(rope, black=0.03, white=0.97, gamma=1.55, grain=5)
save(rope_bw, "seilnetz.png")
save(torn_print(rope_bw, rim=12, amp=7, seed=11), "seilnetz_riss.png")

# 2) Grube (Rijksmuseum RP-F-2001-7-1342-2, CC0) – das „Loch“
pit = load("Gezicht_op_een_diamantmijn_nabij_Kimberley__RP-F-2001-7-1342-2.jpg").crop((762, 2706, 3030, 4205))
pit_bw = borbones_bw(pit, black=0.015, white=0.995, gamma=1.1, grain=4)
save(pit_bw, "grube.png")
save(torn_print(pit_bw, rim=16, amp=8, seed=21), "grube_riss.png")

# 3) Grube mit Seilen und Förderbahn (RP-F-2001-7-1342-3, CC0)
pit2 = load("Gezicht_op_een_diamantmijn_nabij_Kimberl_berley__RP-F-2001-7-1342-3.jpg").crop((820, 2870, 3040, 4405))
pit2_bw = borbones_bw(pit2, black=0.015, white=0.995, gamma=1.1, grain=4)
save(pit2_bw, "grube2.png")

# 4) Arbeiter 1873 („Types of Labour“)
lab = load("DF1873_Types_of_Labour.jpg")
lab_bw = borbones_bw(lab, black=0.02, white=0.99, gamma=1.15, grain=5)
save(lab_bw, "arbeiter.png")
save(torn_print(lab_bw, rim=14, amp=6, seed=31), "arbeiter_riss.png")

# 5) Landschaft Du Toit's Pan 1873 (für das umstrittene Land)
land = load("DF1873_DuToit_s_Pan.jpg").crop((0, 0, 1920, 900))
land_bw = borbones_bw(land, black=0.02, white=0.985, gamma=1.3, grain=5)
save(land_bw, "land.png")

# 6) Compound-Postkarte (frühes 20. Jh., gemeinfrei/CC0): Drahtnetz über dem Lager
pc = load("Kimberley__in_the_native_Compound__asset_t_v2WcdjUQiKKKHptLjMB7xVws.jpg").crop((28, 12, 1255, 680))
pc_bw = borbones_bw(pc, black=0.02, white=0.99, gamma=1.05, grain=6)
save(pc_bw, "compound.png")
hsv = np.asarray(pc.convert("HSV")).astype(np.float32)
sat = hsv[..., 1] / 255.0
hue = hsv[..., 0] / 255.0 * 360
# nur kräftige Rot-/Gelbtöne der Stoffe, nicht der blaugraue Himmel
mask = ((sat > 0.42) & ((hue < 60) | (hue > 330))).astype(np.float32)
mask = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255
col = np.asarray(pc, np.float32)
gray = np.asarray(pc_bw.convert("RGB"), np.float32)
lum = gray.mean(-1, keepdims=True) / 255
# Farbe kräftig und flach: Rot/Gelb aus unserer Palette, mit Helligkeit des Fotos moduliert
red = np.array([215, 38, 61], np.float32); yel = np.array([227, 162, 26], np.float32)
is_yel = ((hue > 35) & (hue < 60))[..., None]
flat = np.where(is_yel, yel, red) * (0.55 + 0.6 * lum)
out = gray * (1 - mask[..., None]) + np.clip(flat, 0, 255) * mask[..., None]
pc_col = Image.fromarray(out.astype(np.uint8))
save(pc_col, "compound_farbe.png")
save(torn_print(pc_bw, rim=12, amp=6, seed=41), "compound_riss.png")
save(torn_print(pc_col, rim=12, amp=6, seed=41), "compound_farbe_riss.png")

# ---------- Filmkorn (3 Bilder, wechseln auf Zweiern) ----------
for i in range(3):
    n = np.random.default_rng(100 + i).normal(128, 38, (540, 960)).clip(0, 255).astype(np.uint8)
    save(Image.fromarray(n).resize((1920, 1080), Image.NEAREST), f"grain_{i}.png")
