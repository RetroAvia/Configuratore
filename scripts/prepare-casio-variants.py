"""
Prepara i 6 nuovi modelli Casio F-91W in qualità Studio HD (2048px) per il Configuratore.

1. Carica le 6 immagini JPG HD da D:\\RetroAvia\\Casio\\Modelli Base Configuratore\\ via Pillow.
2. Scontorna lo sfondo nero esterno con flood-fill connesso ai bordi (preservando dettagli e trasparenze).
3. Ritaglia e ridimensiona con ricampionamento LANCZOS a 1000 px di larghezza (base.webp + thumb.webp + social.jpg).
4. Rileva con precisione millimetrica il rettangolo interno del display LCD (`clipArea`) includendo
   l'intero vetro (icone segnale/sveglia, PM, SU 30 e 10:58:50) e genera overlay.webp nitido.
5. Stampa le coordinate esatte JSON e genera sia `qa_sheet.png` che `qa_lcd_zoom.png` per QA visuale.
"""

from collections import deque
import json
import os
import subprocess
import sys
import numpy as np
from PIL import Image, ImageDraw

SOURCE_DIR = r"D:\RetroAvia\Casio\Modelli Base Configuratore"
OUT_ROOT = r"c:\Progetti\Configuratore\public\products"
SOCIAL_SCRIPT = r"c:\Progetti\Configuratore\scripts\genera-anteprime-social.py"
SCRATCH_DIR = r"C:\Users\porca\.gemini\antigravity\brain\58505d41-dc5d-4db3-8745-9b07af298fab\scratch\new_casio"

MODELS = [
    ("casio-f91wb-7a", "F-91WB-7A_Bianco_HD.jpg", 14),
    ("casio-f91wb-1a", "F-91WB-1A_Nero_HD.jpg", 7),
    ("casio-f91wb-2a1", "F-91WB-2A1_Blu_HD.jpg", 14),
    ("casio-f91ws-2", "F-91WS-2_Azzurro-Trasparente_HD.jpg", 14),
    ("casio-f91ws-4", "F-91WS-4_Rosa-Trasparente_HD.jpg", 14),
    ("casio-f91ws-7", "F-91WS-7_Crystal-Trasparente_HD.jpg", 14),
]


def floodfill_black_bg(arr: np.ndarray, threshold: int) -> np.ndarray:
    h, w, _ = arr.shape
    rgb = arr[..., :3].astype(np.int16)
    ch_max = rgb.max(axis=2)
    is_bg_candidate = ch_max <= threshold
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

    neighbor_bg = np.zeros((h, w), dtype=bool)
    neighbor_bg[1:, :] |= visited[:-1, :]
    neighbor_bg[:-1, :] |= visited[1:, :]
    neighbor_bg[:, 1:] |= visited[:, :-1]
    neighbor_bg[:, :-1] |= visited[:, 1:]
    edge = (~visited) & neighbor_bg & (ch_max <= threshold + 16)
    out[edge, 3] = np.clip((ch_max[edge] - threshold) / 16.0 * 255.0, 24, 255).astype(np.uint8)
    return out


def detect_lcd_rect(base_img: Image.Image) -> tuple[int, int, int, int]:
    """Rileva con precisione l'intera finestra del display LCD evitando tagli sui bordi."""
    arr = np.asarray(base_img.convert("RGBA"))
    h, w, _ = arr.shape
    rgb = arr[..., :3].astype(np.float32)
    alpha = arr[..., 3]

    # Wide bezel region enclosing entire faceplate LCD without strap/links
    y0, y1 = int(h * 0.36), int(h * 0.62)
    x0, x1 = int(w * 0.16), int(w * 0.84)

    sub = rgb[y0:y1, x0:x1]
    a_sub = alpha[y0:y1, x0:x1]
    luma = sub.mean(axis=2)
    chroma = sub.max(axis=2) - sub.min(axis=2)

    # Olive-tan LCD cavity: noticeable green > blue, muted chroma, mid luma
    is_lcd = (a_sub > 200) & (luma >= 115) & (luma <= 205) & (chroma <= 28) & ((sub[..., 1] - sub[..., 2]) >= 4.0)

    row_counts = is_lcd.sum(axis=1)
    max_rc = int(row_counts.max()) if row_counts.size else 0
    # Lower threshold to 0.35 so rows dense with dark digits ("10:58:50") still pass solidly
    valid_rows = np.where(row_counts >= max_rc * 0.35)[0]
    ry0, ry1 = int(valid_rows[0]), int(valid_rows[-1])

    # Keep only the contiguous vertical block around the median valid row
    mid_y = (ry0 + ry1) // 2
    while ry0 < mid_y and row_counts[ry0] < max_rc * 0.25:
        ry0 += 1
    while ry1 > mid_y and row_counts[ry1] < max_rc * 0.25:
        ry1 -= 1

    col_counts = is_lcd[ry0 : ry1 + 1].sum(axis=0)
    max_cc = int(col_counts.max()) if col_counts.size else 0
    valid_cols = np.where(col_counts >= max_cc * 0.42)[0]
    cx0, cx1 = int(valid_cols[0]), int(valid_cols[-1])

    # Small symmetric safety margin inside the glass cavity border (radius 18 at 1000px scale)
    lx = x0 + cx0 - 2
    ly = y0 + ry0 - 2
    lw = (cx1 - cx0 + 1) + 4
    lh = (ry1 - ry0 + 1) + 4
    return (lx, ly, lw, lh)


def extract_lcd_overlay(base_img: Image.Image, lx: int, ly: int, lw: int, lh: int) -> Image.Image:
    """Estrae le cifre/icone LCD scure direttamente dal quadrante HD di questo modello."""
    w, h = base_img.size
    arr = np.asarray(base_img.convert("RGBA")).astype(np.float32)
    roi = arr[ly : ly + lh, lx : lx + lw, :3]
    luma = 0.2126 * roi[..., 0] + 0.7152 * roi[..., 1] + 0.0722 * roi[..., 2]

    pad = 8
    interior = luma[pad : lh - pad, pad : lw - pad]
    bg_luma = float(np.percentile(interior, 72))

    # Avoid dark outer bezel edge shadow right along the perimeter
    mask_in = Image.new("L", (lw, lh), 0)
    ImageDraw.Draw(mask_in).rounded_rectangle((3, 3, lw - 4, lh - 4), radius=16, fill=255)
    inside = np.asarray(mask_in, dtype=np.float32) / 255.0

    diff = bg_luma - luma
    seg_alpha = np.clip((diff - 18.0) / 46.0, 0.0, 1.0) * inside * 255.0

    ov_roi = np.zeros((lh, lw, 4), dtype=np.uint8)
    ov_roi[..., 0] = 10
    ov_roi[..., 1] = 12
    ov_roi[..., 2] = 14
    ov_roi[..., 3] = np.round(seg_alpha).astype(np.uint8)

    ov_canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ov_canvas.paste(Image.fromarray(ov_roi, mode="RGBA"), (lx, ly))
    return ov_canvas


def main() -> None:
    os.makedirs(SCRATCH_DIR, exist_ok=True)
    specs = []
    qa_tiles = []
    zoom_tiles = []

    for slug, filename, thresh in MODELS:
        src_path = os.path.join(SOURCE_DIR, filename)
        img = Image.open(src_path).convert("RGBA")
        arr = np.asarray(img)

        cut = floodfill_black_bg(arr, threshold=thresh)
        cut_img = Image.fromarray(cut, mode="RGBA")
        bbox = cut_img.getbbox()
        if not bbox:
            raise RuntimeError(f"Empty cutout for {slug}")
        cut_img = cut_img.crop(bbox)

        target_w = 1000
        target_h = int(round(cut_img.height * (target_w / cut_img.width)))
        base_img = cut_img.resize((target_w, target_h), Image.LANCZOS)

        out_dir = os.path.join(OUT_ROOT, slug)
        os.makedirs(out_dir, exist_ok=True)
        base_path = os.path.join(out_dir, "base.webp")
        thumb_path = os.path.join(out_dir, "thumb.webp")
        overlay_path = os.path.join(out_dir, "overlay.webp")
        social_path = os.path.join(out_dir, "social.jpg")

        base_img.save(base_path, "WEBP", quality=92, method=6)

        thumb_w = 480
        thumb_h = int(round(target_h * (thumb_w / target_w)))
        base_img.resize((thumb_w, thumb_h), Image.LANCZOS).save(thumb_path, "WEBP", quality=90, method=6)

        lx, ly, lw, lh = detect_lcd_rect(base_img)
        ov_canvas = extract_lcd_overlay(base_img, lx, ly, lw, lh)
        ov_canvas.save(overlay_path, "WEBP", quality=92, method=6)

        subprocess.run(
            [sys.executable, SOCIAL_SCRIPT, base_path, social_path],
            check=True,
            cwd=r"c:\Progetti\Configuratore",
        )

        ev_w = int(round(target_w * 0.78))
        ev_h = int(round(ev_w * 1.08))
        ev_x = (target_w - ev_w) // 2
        ev_y = max(0, int(ly - ev_h * 0.36))

        spec = {
            "slug": slug,
            "canvas": {"width": target_w, "height": target_h},
            "clipArea": {"type": "rect", "x": lx, "y": ly, "width": lw, "height": lh, "radius": 18},
            "editorView": {"x": ev_x, "y": ev_y, "width": ev_w, "height": ev_h},
        }
        specs.append(spec)

        # QA tile 1: Full watch with gradient dial & LCD digits overlay
        tile = Image.new("RGBA", (target_w, target_h), (24, 19, 17, 255))
        tile.paste(base_img, (0, 0), base_img)
        px = np.zeros((lh, lw, 4), dtype=np.uint8)
        px[..., 0] = np.linspace(217, 34, lw, dtype=np.uint8)[None, :]
        px[..., 1] = np.linspace(45, 211, lh, dtype=np.uint8)[:, None]
        px[..., 2] = np.linspace(238, 82, lw, dtype=np.uint8)[None, :]
        px[..., 3] = 255
        grad = Image.fromarray(px, mode="RGBA")
        mask_r = Image.new("L", (lw, lh), 0)
        ImageDraw.Draw(mask_r).rounded_rectangle((0, 0, lw - 1, lh - 1), radius=18, fill=255)
        tile.paste(grad, (lx, ly), mask_r)
        tile.paste(ov_canvas, (0, 0), ov_canvas)
        qa_tiles.append(tile.resize((360, int(round(360 * target_h / target_w))), Image.LANCZOS))

        # QA tile 2: Zoomed LCD region with bright dashed/solid drop-zone box drawn on base_img
        pad_x, pad_y = 65, 65
        crop_box = (max(0, lx - pad_x), max(0, ly - pad_y), min(target_w, lx + lw + pad_x), min(target_h, ly + lh + pad_y))
        z_img = Image.new("RGBA", (target_w, target_h), (24, 19, 17, 255))
        z_img.paste(base_img, (0, 0), base_img)
        draw = ImageDraw.Draw(z_img)
        draw.rounded_rectangle((lx, ly, lx + lw - 1, ly + lh - 1), radius=18, outline=(255, 80, 80, 255), width=3)
        z_crop = z_img.crop(crop_box).resize((460, int(round(460 * (crop_box[3] - crop_box[1]) / (crop_box[2] - crop_box[0])))), Image.LANCZOS)
        zoom_tiles.append((slug, z_crop))

    max_th = max(t.height for t in qa_tiles)
    sheet = Image.new("RGB", (360 * 3 + 40, max_th * 2 + 30), (14, 11, 10))
    for i, t in enumerate(qa_tiles):
        col = i % 3
        row = i // 3
        sheet.paste(t.convert("RGB"), (10 + col * 370, 10 + row * (max_th + 10)))
    qa_path = os.path.join(SCRATCH_DIR, "qa_sheet.png")
    sheet.save(qa_path)

    max_zh = max(t[1].height for t in zoom_tiles)
    z_sheet = Image.new("RGB", (460 * 3 + 40, (max_zh + 24) * 2 + 20), (14, 11, 10))
    z_draw = ImageDraw.Draw(z_sheet)
    for i, (slug, zt) in enumerate(zoom_tiles):
        col = i % 3
        row = i // 3
        x0 = 10 + col * 470
        y0 = 10 + row * (max_zh + 24)
        z_sheet.paste(zt.convert("RGB"), (x0, y0 + 18))
        z_draw.text((x0 + 4, y0), slug, fill=(242, 188, 82))
    zoom_path = os.path.join(SCRATCH_DIR, "qa_lcd_zoom.png")
    z_sheet.save(zoom_path)

    print("=== SPECS_JSON ===")
    print(json.dumps(specs, indent=2))
    print(f"QA sheet saved to: {qa_path}")
    print(f"QA LCD zoom saved to: {zoom_path}")


if __name__ == "__main__":
    main()
