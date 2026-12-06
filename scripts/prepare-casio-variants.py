"""
Prepara i 6 nuovi modelli Casio F-91W (varianti colore/trasparenti) per il Configuratore.

1. Decodifica gli .avif da D:\\RetroAvia\\Casio\\Modelli Base Configuratore\\ via ffmpeg.
2. Rimuove eventuali bande nere laterali e scontorna lo sfondo bianco esterno con
   flood-fill connesso ai bordi (preservando le trasparenze e i dettagli interni).
3. Ritaglia e ridimensiona in alta qualità a 1000 px di larghezza (base.webp + thumb.webp + social.jpg).
4. Rileva con precisione il rettangolo interno del display LCD (clipArea) e genera
   overlay.webp nitido con le cifre LCD estratte dal master F-91W.
5. Stampa le coordinate esatte JSON e genera una tavola QA visuale (`qa_sheet.png`).
"""

from collections import deque
import json
import os
import subprocess
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

FFMPEG = r"c:\Progetti\RetroAvia-Reel\node_modules\@remotion\compositor-win32-x64-msvc\ffmpeg.exe"
SOURCE_DIR = r"D:\RetroAvia\Casio\Modelli Base Configuratore"
OUT_ROOT = r"c:\Progetti\Configuratore\public\products"
MASTER_OVERLAY = r"c:\Progetti\Configuratore\public\products\casio-f91w\overlay.webp"
SOCIAL_SCRIPT = r"c:\Progetti\Configuratore\scripts\genera-anteprime-social.py"
SCRATCH_DIR = r"C:\Users\porca\.gemini\antigravity\brain\58505d41-dc5d-4db3-8745-9b07af298fab\scratch\new_casio"

# Master F-91W LCD box inside overlay.webp (1114x2021)
MASTER_LCD_BOX = (248, 803, 248 + 585, 803 + 293)

MODELS = [
    ("casio-f91wb-7a", "F-91WB-7A_Bianco.avif", 250, True),
    ("casio-f91wb-1a", "F-91WB-1A_Nero.avif", 242, False),
    ("casio-f91wb-2a1", "F-91WB-2A1_Blu.avif", 242, False),
    ("casio-f91ws-2", "F-91WS-2_Azzurro-Trasparente.avif", 244, False),
    ("casio-f91ws-4", "F-91WS-4_Rosa-Trasparente.avif", 244, False),
    ("casio-f91ws-7", "F-91WS-7_Crystal-Trasparente.avif", 248, False),
]


def decode_avif(src_path: str, tmp_png: str) -> Image.Image:
    subprocess.run(
        [FFMPEG, "-y", "-v", "error", "-i", src_path, tmp_png],
        check=True,
    )
    return Image.open(tmp_png).convert("RGBA")


def strip_black_bars(arr: np.ndarray) -> np.ndarray:
    rgb = arr[..., :3]
    col_max = rgb.max(axis=(0, 2))
    row_max = rgb.max(axis=(1, 2))
    xs = np.where(col_max > 14)[0]
    ys = np.where(row_max > 14)[0]
    if len(xs) == 0 or len(ys) == 0:
        return arr
    return arr[ys[0] : ys[-1] + 1, xs[0] : xs[-1] + 1]


def floodfill_white_bg(arr: np.ndarray, threshold: int) -> np.ndarray:
    h, w, _ = arr.shape
    rgb = arr[..., :3].astype(np.int16)
    is_bg_candidate = (rgb[..., 0] >= threshold) & (rgb[..., 1] >= threshold) & (rgb[..., 2] >= threshold)
    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()

    for x in range(w):
        if is_bg_candidate[0, x]:
            visited[0, x] = True
            q.append((0, x))
        if is_bg_candidate[h - 1, x] and not visited[h - 1, x]:
            visited[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if is_bg_candidate[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            q.append((y, 0))
        if is_bg_candidate[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg_candidate[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    out = arr.copy()
    out[visited, 3] = 0

    # Soften immediate 1px boundary pixels with very high whiteness to avoid white halos
    bg_float = visited.astype(np.float32)
    neighbor_bg = np.zeros((h, w), dtype=bool)
    neighbor_bg[1:, :] |= visited[:-1, :]
    neighbor_bg[:-1, :] |= visited[1:, :]
    neighbor_bg[:, 1:] |= visited[:, :-1]
    neighbor_bg[:, :-1] |= visited[:, 1:]
    luma = rgb.mean(axis=2)
    edge = (~visited) & neighbor_bg & (luma >= threshold - 22)
    # Feather edge proportionally to how white it is
    out[edge, 3] = np.clip((threshold - luma[edge]) / 22.0 * 255.0, 20, 255).astype(np.uint8)
    _ = bg_float
    return out


def detect_lcd_rect(base_img: Image.Image) -> tuple[int, int, int, int]:
    """Rileva con precisione il rettangolo interno LCD evitando cornice esterna e scritte."""
    arr = np.asarray(base_img.convert("RGBA"))
    h, w, _ = arr.shape
    rgb = arr[..., :3].astype(np.float32)
    alpha = arr[..., 3]

    # Confined inner bezel search region: avoids top frame & white/silver outer casing
    y0, y1 = int(h * 0.415), int(h * 0.565)
    x0, x1 = int(w * 0.275), int(w * 0.725)

    sub = rgb[y0:y1, x0:x1]
    a_sub = alpha[y0:y1, x0:x1]
    luma = sub.mean(axis=2)
    chroma = sub.max(axis=2) - sub.min(axis=2)

    # Olive-tan LCD glass has G noticeably above B and lower chroma than blue/pink cases
    is_lcd = (a_sub > 200) & (luma >= 122) & (luma <= 202) & (chroma <= 24) & ((sub[..., 1] - sub[..., 2]) >= 6.0)
    if is_lcd.sum() < 8000:
        is_lcd = (a_sub > 200) & (luma >= 125) & (luma <= 198) & (chroma <= 20) & ((sub[..., 1] - sub[..., 2]) >= 4.0)

    row_counts = is_lcd.sum(axis=1)
    max_rc = row_counts.max() if row_counts.size else 0
    valid_rows = np.where(row_counts >= max_rc * 0.55)[0]
    ry0, ry1 = int(valid_rows[0]), int(valid_rows[-1])

    col_counts = is_lcd[ry0 : ry1 + 1].sum(axis=0)
    max_cc = col_counts.max() if col_counts.size else 0
    valid_cols = np.where(col_counts >= max_cc * 0.55)[0]
    cx0, cx1 = int(valid_cols[0]), int(valid_cols[-1])

    # Tight fit inside bezel without overlapping printed white/pink lines
    lx = x0 + cx0 - 1
    ly = y0 + ry0 - 1
    lw = (cx1 - cx0 + 1) + 2
    lh = (ry1 - ry0 + 1) + 2
    return (lx, ly, lw, lh)


def extract_lcd_overlay(base_img: Image.Image, lx: int, ly: int, lw: int, lh: int) -> Image.Image:
    """Estrae le cifre/icone LCD scure direttamente dal quadrante reale di questo modello."""
    w, h = base_img.size
    arr = np.asarray(base_img.convert("RGBA")).astype(np.float32)
    roi = arr[ly : ly + lh, lx : lx + lw, :3]
    luma = 0.2126 * roi[..., 0] + 0.7152 * roi[..., 1] + 0.0722 * roi[..., 2]

    # Olive backdrop brightness is around 75th percentile of interior LCD pixels
    pad = 8
    interior = luma[pad : lh - pad, pad : lw - pad]
    bg_luma = float(np.percentile(interior, 72))

    # Avoid dark 4px outer bezel shadow right on the rounded rect border
    mask_in = Image.new("L", (lw, lh), 0)
    ImageDraw.Draw(mask_in).rounded_rectangle((4, 4, lw - 5, lh - 5), radius=18, fill=255)
    inside = np.asarray(mask_in, dtype=np.float32) / 255.0

    # Smooth alpha extraction for dark digital segments
    diff = bg_luma - luma
    seg_alpha = np.clip((diff - 18.0) / 48.0, 0.0, 1.0) * inside * 255.0

    ov_roi = np.zeros((lh, lw, 4), dtype=np.uint8)
    ov_roi[..., 0] = 12
    ov_roi[..., 1] = 14
    ov_roi[..., 2] = 16
    ov_roi[..., 3] = np.round(seg_alpha).astype(np.uint8)

    ov_canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ov_canvas.paste(Image.fromarray(ov_roi, mode="RGBA"), (lx, ly))
    return ov_canvas


def main() -> None:
    os.makedirs(SCRATCH_DIR, exist_ok=True)
    specs = []
    qa_tiles = []

    for slug, filename, thresh, has_black_bars in MODELS:
        src_path = os.path.join(SOURCE_DIR, filename)
        tmp_png = os.path.join(SCRATCH_DIR, f"{slug}_raw.png")
        img = decode_avif(src_path, tmp_png)
        arr = np.asarray(img)
        if has_black_bars:
            arr = strip_black_bars(arr)

        cut = floodfill_white_bg(arr, threshold=thresh)
        cut_img = Image.fromarray(cut, mode="RGBA")
        bbox = cut_img.getbbox()
        if not bbox:
            raise RuntimeError(f"Empty cutout for {slug}")
        cut_img = cut_img.crop(bbox)

        # Normalize width to 1000px matching F-91W scale
        target_w = 1000
        target_h = int(round(cut_img.height * (target_w / cut_img.width)))
        base_img = cut_img.resize((target_w, target_h), Image.LANCZOS)
        if cut_img.width < 600:
            # Gentle crispness boost on smaller 408px official press thumbnails
            base_img = base_img.filter(ImageFilter.UnsharpMask(radius=1.1, percent=110, threshold=3))

        out_dir = os.path.join(OUT_ROOT, slug)
        os.makedirs(out_dir, exist_ok=True)
        base_path = os.path.join(out_dir, "base.webp")
        thumb_path = os.path.join(out_dir, "thumb.webp")
        overlay_path = os.path.join(out_dir, "overlay.webp")
        social_path = os.path.join(out_dir, "social.jpg")

        base_img.save(base_path, "WEBP", quality=90, method=6)

        thumb_w = 480
        thumb_h = int(round(target_h * (thumb_w / target_w)))
        base_img.resize((thumb_w, thumb_h), Image.LANCZOS).save(thumb_path, "WEBP", quality=88, method=6)

        lx, ly, lw, lh = detect_lcd_rect(base_img)
        ov_canvas = extract_lcd_overlay(base_img, lx, ly, lw, lh)
        ov_canvas.save(overlay_path, "WEBP", quality=92, method=6)

        subprocess.run(
            [sys.executable, SOCIAL_SCRIPT, base_path, social_path],
            check=True,
            cwd=r"c:\Progetti\Configuratore",
        )

        # Focused editorView zoomed on the watch bezel
        ev_w = int(round(target_w * 0.78))
        ev_h = int(round(ev_w * 1.08))
        ev_x = (target_w - ev_w) // 2
        ev_y = max(0, int(ly - ev_h * 0.36))

        spec = {
            "slug": slug,
            "canvas": {"width": target_w, "height": target_h},
            "clipArea": {"type": "rect", "x": lx, "y": ly, "width": lw, "height": lh, "radius": 24},
            "editorView": {"x": ev_x, "y": ev_y, "width": ev_w, "height": ev_h},
        }
        specs.append(spec)

        # Build QA composite tile (base + colorful gradient in clipArea + digits overlay)
        tile = Image.new("RGBA", (target_w, target_h), (24, 19, 17, 255))
        tile.paste(base_img, (0, 0), base_img)
        grad = Image.new("RGBA", (lw, lh))
        px = np.zeros((lh, lw, 4), dtype=np.uint8)
        px[..., 0] = np.linspace(217, 34, lw, dtype=np.uint8)[None, :]
        px[..., 1] = np.linspace(45, 211, lh, dtype=np.uint8)[:, None]
        px[..., 2] = np.linspace(238, 82, lw, dtype=np.uint8)[None, :]
        px[..., 3] = 255
        grad = Image.fromarray(px, mode="RGBA")
        mask_r = Image.new("L", (lw, lh), 0)
        ImageDraw.Draw(mask_r).rounded_rectangle((0, 0, lw - 1, lh - 1), radius=24, fill=255)
        tile.paste(grad, (lx, ly), mask_r)
        tile.paste(ov_canvas, (0, 0), ov_canvas)
        qa_tiles.append(tile.resize((360, int(round(360 * target_h / target_w))), Image.LANCZOS))

    # Build 3x2 visual QA sheet
    max_th = max(t.height for t in qa_tiles)
    sheet = Image.new("RGB", (360 * 3 + 40, max_th * 2 + 30), (14, 11, 10))
    for i, t in enumerate(qa_tiles):
        col = i % 3
        row = i // 3
        sheet.paste(t.convert("RGB"), (10 + col * 370, 10 + row * (max_th + 10)))
    qa_path = os.path.join(SCRATCH_DIR, "qa_sheet.png")
    sheet.save(qa_path)
    print("=== SPECS_JSON ===")
    print(json.dumps(specs, indent=2))
    print(f"QA sheet saved to: {qa_path}")


if __name__ == "__main__":
    main()
