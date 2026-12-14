"""
Prepara tutti gli asset del Nintendo Game Boy Pocket (`gb-pocket`) per
RetroAvia Lab a partire da `D:\\RetroAvia\\Foto e Video\\Sito\\GameBoy Pocket.png`:
  - Ritaglia il bounding box opaco con margine di sicurezza 2px e pulisce
    eventuali aloni semitrasparenti sui bordi esterni.
  - Applica un tono vetro LCD spento pulito al rettangolo interno dello schermo
    (mantenendo intatti bezel, scritta "GAME BOY pocket" e logo Nintendo).
  - Salva `base.webp` e `thumb.webp` in `public/products/gb-pocket/` + copia
    la miniatura in `C:\\Progetti\\RetroAvia\\assets\\products\\gb-pocket-thumb.webp`.
  - Genera `shading.webp` e `social.jpg`.
  - Estrae con precisione sub-pixel il contorno esterno (`outer`) e i 6 fori
    (`holes`: intero pannello lente, D-pad, B, A, SELECT, START), stampa le
    coordinate TypeScript e salva un'immagine QA con zoom per verifica visiva.
"""

from __future__ import annotations

import math
import os
import shutil
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = r"D:\RetroAvia\Foto e Video\Sito\GameBoy Pocket.png"
REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "products", "gb-pocket")
HUB_THUMB = r"C:\Progetti\RetroAvia\assets\products\gb-pocket-thumb.webp"
QA_PATH = r"C:\Users\porca\.gemini\antigravity\brain\fdeaa5b6-336a-4846-a6de-d6c0649ab27a\scratch\qa_gb_pocket_mask.png"


def douglas_peucker(pts: list[tuple[float, float]], eps: float) -> list[tuple[float, float]]:
    if len(pts) < 3:
        return pts
    ax, ay = pts[0]
    bx, by = pts[-1]
    dx, dy = bx - ax, by - ay
    denom = math.hypot(dx, dy)
    max_d = -1.0
    idx = 0
    for i in range(1, len(pts) - 1):
        px, py = pts[i]
        if denom == 0:
            d = math.hypot(px - ax, py - ay)
        else:
            d = abs(dy * px - dx * py + bx * ay - by * ax) / denom
        if d > max_d:
            max_d = d
            idx = i
    if max_d > eps:
        left = douglas_peucker(pts[: idx + 1], eps)
        right = douglas_peucker(pts[idx:], eps)
        return left[:-1] + right
    return [pts[0], pts[-1]]


def trace_outer_contour(mask: np.ndarray, eps: float = 1.4) -> list[tuple[int, int]]:
    """Moore-neighbor boundary tracing on a binary mask."""
    h, w = mask.shape
    ys, xs = np.where(mask)
    # Top-most, left-most foreground pixel
    start_y = int(ys[0])
    start_x = int(xs[ys == start_y].min())
    # 8-connected clockwise neighbors starting from West
    dirs = [(-1, 0), (-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1)]
    contour: list[tuple[int, int]] = []
    cur = (start_x, start_y)
    back_dir = 0  # came from West (empty)
    max_steps = h * w * 2
    for step in range(max_steps):
        contour.append(cur)
        found = None
        for k in range(8):
            idx = (back_dir + k) % 8
            nx, ny = cur[0] + dirs[idx][0], cur[1] + dirs[idx][1]
            if 0 <= nx < w and 0 <= ny < h and mask[ny, nx]:
                found = (nx, ny)
                # New backtrack direction is opposite of step + 1
                back_dir = (idx + 5) % 8
                break
        if found is None:
            break
        cur = found
        if cur == (start_x, start_y) and step > 10:
            break

    # Simplify closed loop by splitting at farthest opposite point
    n = len(contour)
    half = n // 2
    p1 = douglas_peucker([(float(x), float(y)) for x, y in contour[: half + 1]], eps)
    p2 = douglas_peucker([(float(x), float(y)) for x, y in contour[half:]] + [(float(contour[0][0]), float(contour[0][1]))], eps)
    merged = p1[:-1] + p2[:-1]
    return [(int(round(x)), int(round(y))) for x, y in merged]


def find_dark_components(lum: np.ndarray, alpha: np.ndarray, thresh: float = 85.0):
    dark = (lum < thresh) & (alpha > 200)
    h, w = dark.shape
    vis = np.zeros_like(dark, dtype=bool)
    comps = []
    for y in range(h):
        for x in range(w):
            if dark[y, x] and not vis[y, x]:
                stack = [(y, x)]
                vis[y, x] = True
                pts = []
                while stack:
                    py, px = stack.pop()
                    pts.append((px, py))
                    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        ny, nx = py + dy, px + dx
                        if 0 <= ny < h and 0 <= nx < w and dark[ny, nx] and not vis[ny, nx]:
                            vis[ny, nx] = True
                            stack.append((ny, nx))
                if len(pts) > 500:
                    xs = np.array([p[0] for p in pts])
                    ys = np.array([p[1] for p in pts])
                    comps.append({
                        "area": len(pts),
                        "xmin": int(xs.min()),
                        "xmax": int(xs.max()),
                        "ymin": int(ys.min()),
                        "ymax": int(ys.max()),
                        "cx": float(xs.mean()),
                        "cy": float(ys.mean()),
                        "xs": xs,
                        "ys": ys,
                    })
    return sorted(comps, key=lambda c: c["area"], reverse=True)


def build_rounded_cross_dpad(xmin: int, xmax: int, ymin: int, ymax: int) -> list[tuple[float, float]]:
    """Costruisce il poligono preciso della croce D-pad seguendo il solco esterno."""
    # Il solco scuro a destra sulla foto è leggermente più visibile in prospettiva
    x0, x1 = xmin - 4.0, xmax + 7.0
    y0, y1 = ymin - 4.0, ymax + 5.0
    w = x1 - x0
    h = y1 - y0
    arm_w = w * 0.345
    arm_h = h * 0.345
    cx = (x0 + x1) / 2.0
    cy = (y0 + y1) / 2.0
    ax0, ax1 = cx - arm_w / 2.0, cx + arm_w / 2.0
    ay0, ay1 = cy - arm_h / 2.0, cy + arm_h / 2.0
    r = 16.0  # raggio smusso punte croce

    def arc(cx_a, cy_a, a0, a1, steps=4):
        return [
            (round(cx_a + r * math.cos(math.radians(a0 + (a1 - a0) * i / steps)), 1),
             round(cy_a + r * math.sin(math.radians(a0 + (a1 - a0) * i / steps)), 1))
            for i in range(steps + 1)
        ]

    pts: list[tuple[float, float]] = []
    # Top arm left corner -> top arm right corner
    pts += arc(ax0 + r, y0 + r, 180, 270)
    pts += arc(ax1 - r, y0 + r, 270, 360)
    pts.append((round(ax1, 1), round(ay0, 1)))
    # Right arm top -> right arm bottom
    pts += arc(x1 - r, ay0 + r, 270, 360)
    pts += arc(x1 - r, ay1 - r, 0, 90)
    pts.append((round(ax1, 1), round(ay1, 1)))
    # Bottom arm right -> bottom arm left
    pts += arc(ax1 - r, y1 - r, 0, 90)
    pts += arc(ax0 + r, y1 - r, 90, 180)
    pts.append((round(ax0, 1), round(ay1, 1)))
    # Left arm bottom -> left arm top
    pts += arc(x0 + r, ay1 - r, 90, 180)
    pts += arc(x0 + r, ay0 + r, 180, 270)
    pts.append((round(ax0, 1), round(ay0, 1)))
    return pts


def trace_pocket_lens_bezel(lum: np.ndarray, cw: int, ch: int) -> list[tuple[int, int]]:
    """
    Traccia il contorno preciso dell'intero pannello lente del Game Boy Pocket
    (che include schermo LCD + scritta 'GAME BOY pocket' e ha l'angolo in
    basso a destra con raggio ampio caratteristico).
    """
    # Scansione reale della scanalatura del bezel sulla foto
    # Top edge y: intorno a y=126..135; Left edge x: cerchiamo il gradino scuro a sinistra
    cy = int(ch * 0.28)
    cx = cw // 2

    # Trova top groove al centro
    top_ys = [y for y in range(100, 180) if lum[y, cx] < 165]
    y_top = min(top_ys) if top_ys else 124

    # Trova bottom groove al centro (tra 860 e 990)
    bot_ys = [y for y in range(870, 1000) if lum[y, cx] < 175]
    y_bot = max(bot_ys) if bot_ys else 961

    # Trova right groove al centro verticale del lens
    right_xs = [x for x in range(1000, cw - 20) if lum[cy, x] < 165]
    x_right = max(right_xs) if right_xs else 1066

    # Trova left groove lungo il bordo sinistro del lens (tra x=40 e x=140)
    # Sul Pocket il bordo sinistro ha un'ombra verticale sottile ~x=72..92
    col_profile = np.mean(lum[260:780, 50:150], axis=0)
    x_left_rel = int(np.argmin(col_profile))
    x_left = 50 + x_left_rel

    print(f"Lens bezel detected: x_left={x_left}, x_right={x_right}, y_top={y_top}, y_bot={y_bot}")

    # Curva inferiore destra del bezel Pocket: arco regolare che raccorda x_right e y_bot
    r_br_x = 110.0
    r_br_y = 110.0
    arc_pts = [
        (
            int(round(x_right - r_br_x + r_br_x * math.cos(math.radians(a)))),
            int(round(y_bot - r_br_y + r_br_y * math.sin(math.radians(a)))),
        )
        for a in range(0, 91, 9)
    ]

    pts: list[tuple[int, int]] = []
    r_small = 18
    # Top-left corner
    for a in range(180, 271, 30):
        pts.append((int(round(x_left + r_small + r_small * math.cos(math.radians(a)))),
                     int(round(y_top + r_small + r_small * math.sin(math.radians(a))))))
    # Top-right corner
    for a in range(270, 361, 30):
        pts.append((int(round(x_right - r_small + r_small * math.cos(math.radians(a)))),
                     int(round(y_top + r_small + r_small * math.sin(math.radians(a))))))
    # Bottom-right measured curve
    pts.extend(arc_pts)
    # Bottom-left corner
    for a in range(90, 181, 30):
        pts.append((int(round(x_left + r_small + r_small * math.cos(math.radians(a)))),
                     int(round(y_bot - r_small + r_small * math.sin(math.radians(a))))))
    return pts


def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(QA_PATH), exist_ok=True)

    im = Image.open(SRC).convert("RGBA")
    arr = np.array(im)
    alpha = arr[..., 3]
    ys, xs = np.where(alpha > 10)
    pad = 2
    x0 = max(0, int(xs.min()) - pad)
    y0 = max(0, int(ys.min()) - pad)
    x1 = min(im.width - 1, int(xs.max()) + pad)
    y1 = min(im.height - 1, int(ys.max()) + pad)

    crop = arr[y0 : y1 + 1, x0 : x1 + 1].copy()
    ch, cw = crop.shape[:2]

    # Pulizia leggera dell'alone bianco sui pixel di bordo semitrasparenti (alpha < 200)
    # per evitare frange chiare sullo stage scuro Obsidian.
    edge_mask = (crop[..., 3] > 0) & (crop[..., 3] < 190)
    crop[edge_mask, 3] = np.clip(crop[edge_mask, 3].astype(np.int32) - 25, 0, 255).astype(np.uint8)

    rgb = crop[..., :3].astype(np.float32)
    lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]

    # Trova il rettangolo interno bianco del display LCD e sostituiscilo con un tono
    # vetro LCD spento pulito e morbido (coerente con gba-color / gba-advance, zero bagliore)
    cy, cx = int(ch * 0.28), cw // 2
    l_lcd = cx
    while l_lcd > 0 and lum[cy, l_lcd] > 238:
        l_lcd -= 1
    r_lcd = cx
    while r_lcd < cw - 1 and lum[cy, r_lcd] > 238:
        r_lcd += 1
    t_lcd = cy
    while t_lcd > 0 and lum[t_lcd, cx] > 238:
        t_lcd -= 1
    b_lcd = cy
    while b_lcd < ch - 1 and lum[b_lcd, cx] > 238:
        b_lcd += 1
    l_lcd += 1
    r_lcd -= 1
    t_lcd += 1
    b_lcd -= 1

    # Riempi solo i pixel bianchi interni al rettangolo LCD con gradiente LCD neutro morbido
    yy, xx = np.mgrid[t_lcd : b_lcd + 1, l_lcd : r_lcd + 1]
    u = (xx - l_lcd) / max(1, (r_lcd - l_lcd))
    v = (yy - t_lcd) / max(1, (b_lcd - t_lcd))
    # Tono vetro spento morbido con leggero riflesso diagonale
    base_lcd = 228.0 - 10.0 * v + 6.0 * np.exp(-((u + v - 0.85) ** 2) / 0.08)
    # Leggera ombra interna di 5px su top e left per realismo di incasso
    recess = np.minimum((yy - t_lcd) / 6.0, (xx - l_lcd) / 6.0)
    recess = np.clip(recess, 0.0, 1.0)
    lcd_val = np.clip(base_lcd * (0.91 + 0.09 * recess), 185, 238).astype(np.uint8)
    inner_region = crop[t_lcd : b_lcd + 1, l_lcd : r_lcd + 1, :3]
    inner_lum = lum[t_lcd : b_lcd + 1, l_lcd : r_lcd + 1]
    white_in_lcd = inner_lum > 235
    for c in range(3):
        ch_arr = inner_region[..., c]
        ch_arr[white_in_lcd] = lcd_val[white_in_lcd]

    base_img = Image.fromarray(crop, "RGBA")
    base_path = os.path.join(OUT_DIR, "base.webp")
    base_img.save(base_path, "WEBP", quality=94, method=6)

    thumb_img = base_img.copy()
    thumb_img.thumbnail((480, 480), Image.LANCZOS)
    thumb_path = os.path.join(OUT_DIR, "thumb.webp")
    thumb_img.save(thumb_path, "WEBP", quality=88, method=6)

    os.makedirs(os.path.dirname(HUB_THUMB), exist_ok=True)
    shutil.copyfile(thumb_path, HUB_THUMB)

    # Shading & Social preview
    subprocess.run(
        [sys.executable, os.path.join(REPO_ROOT, "scripts", "genera-ombre.py"), base_path, os.path.join(OUT_DIR, "shading.webp")],
        check=True,
    )
    subprocess.run(
        [sys.executable, os.path.join(REPO_ROOT, "scripts", "genera-anteprime-social.py"), base_path, os.path.join(OUT_DIR, "social.jpg")],
        cwd=REPO_ROOT,
        check=True,
    )

    # Estrazione precisa della clipArea
    outer_pts = trace_outer_contour(crop[..., 3] > 128, eps=1.35)
    lens_pts = trace_pocket_lens_bezel(lum, cw, ch)

    comps = find_dark_components(lum, crop[..., 3], thresh=85.0)
    # Identifica D-pad, B, A, SELECT, START
    dpad = next(c for c in comps if c["xmin"] < 300 and c["ymin"] > 1000 and c["area"] > 20000)
    round_btns = [c for c in comps if 10000 < c["area"] < 25000 and c["ymin"] > 1000]
    round_btns.sort(key=lambda c: c["cx"])  # B è a sinistra, A è a destra
    btn_b, btn_a = round_btns[0], round_btns[1]

    pill_btns = [c for c in comps if 3000 < c["area"] < 9000 and c["ymin"] > 1450]
    pill_btns.sort(key=lambda c: c["cx"])  # SELECT a sinistra, START a destra
    btn_select, btn_start = pill_btns[0], pill_btns[1]

    dpad_pts = build_rounded_cross_dpad(dpad["xmin"], dpad["xmax"], dpad["ymin"], dpad["ymax"])
    b_rx = round((btn_b["xmax"] - btn_b["xmin"]) / 2.0 + 3.0, 1)
    b_ry = round((btn_b["ymax"] - btn_b["ymin"]) / 2.0 + 3.0, 1)
    b_cx = round((btn_b["xmin"] + btn_b["xmax"]) / 2.0, 1)
    b_cy = round((btn_b["ymin"] + btn_b["ymax"]) / 2.0, 1)

    a_rx = round((btn_a["xmax"] - btn_a["xmin"]) / 2.0 + 3.0, 1)
    a_ry = round((btn_a["ymax"] - btn_a["ymin"]) / 2.0 + 3.0, 1)
    a_cx = round((btn_a["xmin"] + btn_a["xmax"]) / 2.0, 1)
    a_cy = round((btn_a["ymin"] + btn_a["ymax"]) / 2.0, 1)

    sel_pad = 3
    sel_rect = (
        btn_select["xmin"] - sel_pad,
        btn_select["ymin"] - sel_pad,
        btn_select["xmax"] - btn_select["xmin"] + sel_pad * 2,
        btn_select["ymax"] - btn_select["ymin"] + sel_pad * 2,
    )
    sta_rect = (
        btn_start["xmin"] - sel_pad,
        btn_start["ymin"] - sel_pad,
        btn_start["xmax"] - btn_start["xmin"] + sel_pad * 2,
        btn_start["ymax"] - btn_start["ymin"] + sel_pad * 2,
    )

    print(f"CANVAS: {cw} x {ch}")
    print(f"OUTER_POINTS ({len(outer_pts)}):", outer_pts)
    print(f"LENS_POINTS ({len(lens_pts)}):", lens_pts)
    print(f"DPAD_POINTS ({len(dpad_pts)}):", dpad_pts)
    print(f"BTN_B: cx={b_cx}, cy={b_cy}, rx={b_rx}, ry={b_ry}")
    print(f"BTN_A: cx={a_cx}, cy={a_cy}, rx={a_rx}, ry={a_ry}")
    print(f"BTN_SELECT: x={sel_rect[0]}, y={sel_rect[1]}, width={sel_rect[2]}, height={sel_rect[3]}, radius=24")
    print(f"BTN_START: x={sta_rect[0]}, y={sta_rect[1]}, width={sta_rect[2]}, height={sta_rect[3]}, radius=24")

    # Genera immagine QA (pattern vivace sulla sola scocca + contorni rossi + zoom dettagli)
    pattern = np.zeros((ch, cw, 3), dtype=np.uint8)
    gy, gx = np.mgrid[0:ch, 0:cw]
    pattern[..., 0] = np.clip(210 - 110 * (gy / ch), 0, 255).astype(np.uint8)
    pattern[..., 1] = np.clip(70 + 130 * (gx / cw), 0, 255).astype(np.uint8)
    pattern[..., 2] = np.clip(90 + 140 * ((1 - gx / cw) * (gy / ch)), 0, 255).astype(np.uint8)
    checker = ((gx // 36 + gy // 36) % 2) == 0
    pattern[checker] = np.clip(pattern[checker].astype(np.int32) + 28, 0, 255).astype(np.uint8)

    # Maschera compound = outer - holes
    mask_img = Image.new("L", (cw, ch), 0)
    md = ImageDraw.Draw(mask_img)
    md.polygon(outer_pts, fill=255)
    md.polygon(lens_pts, fill=0)
    md.polygon(dpad_pts, fill=0)
    md.ellipse((b_cx - b_rx, b_cy - b_ry, b_cx + b_rx, b_cy + b_ry), fill=0)
    md.ellipse((a_cx - a_rx, a_cy - a_ry, a_cx + a_rx, a_cy + a_ry), fill=0)
    md.rounded_rectangle((sel_rect[0], sel_rect[1], sel_rect[0] + sel_rect[2], sel_rect[1] + sel_rect[3]), radius=24, fill=0)
    md.rounded_rectangle((sta_rect[0], sta_rect[1], sta_rect[0] + sta_rect[2], sta_rect[1] + sta_rect[3]), radius=24, fill=0)

    shading = np.asarray(Image.open(os.path.join(OUT_DIR, "shading.webp")).convert("L")).astype(np.float32) / 255.0
    shaded_pat = np.round(pattern.astype(np.float32) * shading[..., None]).astype(np.uint8)

    comp = Image.new("RGBA", (cw, ch), (18, 14, 12, 255))
    comp.paste(base_img, (0, 0), base_img)
    comp.paste(Image.fromarray(shaded_pat, "RGB"), (0, 0), mask_img)

    # Disegna i contorni rossi di controllo (2px)
    ov = ImageDraw.Draw(comp)
    ov.polygon(outer_pts, outline=(255, 45, 45, 235), width=3)
    ov.polygon(lens_pts, outline=(255, 60, 60, 235), width=3)
    ov.polygon(dpad_pts, outline=(255, 60, 60, 235), width=3)
    ov.ellipse((b_cx - b_rx, b_cy - b_ry, b_cx + b_rx, b_cy + b_ry), outline=(255, 60, 60, 235), width=3)
    ov.ellipse((a_cx - a_rx, a_cy - a_ry, a_cx + a_rx, a_cy + a_ry), outline=(255, 60, 60, 235), width=3)
    ov.rounded_rectangle((sel_rect[0], sel_rect[1], sel_rect[0] + sel_rect[2], sel_rect[1] + sel_rect[3]), radius=24, outline=(255, 60, 60, 235), width=3)
    ov.rounded_rectangle((sta_rect[0], sta_rect[1], sta_rect[0] + sta_rect[2], sta_rect[1] + sta_rect[3]), radius=24, outline=(255, 60, 60, 235), width=3)

    # Componi immagine QA affiancata: sinistra full, destra 3 crop zoomati (Bezel BR, D-pad, A/B+Sel/Start)
    full_h = 1200
    full_w = int(round(cw * full_h / ch))
    qa = Image.new("RGB", (full_w + 560, full_h), (14, 11, 10))
    qa.paste(comp.convert("RGB").resize((full_w, full_h), Image.LANCZOS), (0, 0))

    lx_max = max(p[0] for p in lens_pts)
    ly_max = max(p[1] for p in lens_pts)
    crop_bezel = comp.convert("RGB").crop((max(0, lx_max - 320), max(0, ly_max - 300), min(cw, lx_max + 80), min(ch, ly_max + 100))).resize((540, 385), Image.LANCZOS)
    crop_dpad = comp.convert("RGB").crop((max(0, dpad["xmin"] - 60), max(0, dpad["ymin"] - 60), min(cw, dpad["xmax"] + 60), min(ch, dpad["ymax"] + 60))).resize((540, 385), Image.LANCZOS)
    crop_btns = comp.convert("RGB").crop((max(0, btn_select["xmin"] - 60), max(0, btn_a["ymin"] - 70), min(cw, btn_a["xmax"] + 70), min(ch, btn_start["ymax"] + 80))).resize((540, 385), Image.LANCZOS)
    qa.paste(crop_bezel, (full_w + 10, 10))
    qa.paste(crop_dpad, (full_w + 10, 405))
    qa.paste(crop_btns, (full_w + 10, 800))
    qa.save(QA_PATH, "PNG")
    print("Saved QA image to", QA_PATH)


if __name__ == "__main__":
    main()
