r"""
Genera render ortografici ad alta risoluzione (vista frontale sul coperchio
chiuso con piatto PEI Bambu Lab A1 testurizzato) e maschere `clipArea` esatte
dalle mesh reali `.3mf` / `.stl` delle 4 custodie Game Boy:
  - `case-gba-sp`      <- D:\RetroAvia\Stampa 3d\Case Game Boy (1).3mf (cerniera in alto)
  - `case-gba-color`   <- D:\RetroAvia\Stampa 3d\Case Game Boy (2).3mf (verticale, profilo curvo in alto)
  - `case-gba-advance` <- D:\RetroAvia\Stampa 3d\Case Game Boy (3).3mf (orizzontale, cerniera in alto)
  - `case-gb-pocket`   <- D:\RetroAvia\Stampa 3d\GBA\GB_POCKET_v8.stl (verticale, angolo tondo in basso a dx)

Salva per ciascuna custodia:
  - `public/products/<slug>/base.webp`
  - `public/products/<slug>/shading.webp`
  - `public/products/<slug>/thumb.webp`
  - `public/products/<slug>/social.jpg`
e stampa i blocchi TypeScript esatti (`canvas`, `clipArea`, `caseDimensionsMm`).
"""

from __future__ import annotations

import math
import os
import struct
import subprocess
import sys
import xml.etree.ElementTree as ET
import zipfile

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
QA_PATH = r"C:\Users\porca\.gemini\antigravity\brain\fdeaa5b6-336a-4846-a6de-d6c0649ab27a\scratch\qa_3d_cases.png"

CASES = [
    {
        "slug": "case-gba-sp",
        "path": r"D:\RetroAvia\Stampa 3d\Case Game Boy (1).3mf",
        "kind": "3mf",
        # Lato vuoto (POS), cerniera in ALTO, ganci in BASSO (right-handed: (-Y) x (+X) = +Z)
        "u_ax": 1, "u_sign": -1.0,
        "v_ax": 0, "v_sign": 1.0,
        "d_ax": 2, "d_sign": 1.0,
        "hinge_center_x": 0.0,
        "cut_min_x": -3.9,
        "px_per_mm": 13.5,
        "inset_mm": 2.4,
    },
    {
        "slug": "case-gba-color",
        "path": r"D:\RetroAvia\Stampa 3d\Case Game Boy (2).3mf",
        "kind": "3mf",
        # Lato vuoto (POS), dritto in ALTO, profilo curvo GBC in BASSO, cerniera a DESTRA, ganci a SINISTRA (right-handed: (-X) x (-Y) = +Z)
        "u_ax": 0, "u_sign": -1.0,
        "v_ax": 1, "v_sign": -1.0,
        "d_ax": 2, "d_sign": 1.0,
        "hinge_center_x": 0.0,
        "cut_min_x": -3.9,
        "px_per_mm": 10.5,
        "inset_mm": 2.4,
    },
    {
        "slug": "case-gba-advance",
        "path": r"D:\RetroAvia\Stampa 3d\Case Game Boy (3).3mf",
        "kind": "3mf",
        # Lato vuoto (POS), orizzontale con cerniera in ALTO e profilo curvo/ganci in BASSO (right-handed: (+Z) x (+X) = +Y)
        "u_ax": 2, "u_sign": 1.0,
        "v_ax": 0, "v_sign": 1.0,
        "d_ax": 1, "d_sign": 1.0,
        "hinge_center_x": 0.0,
        "cut_min_x": -3.9,
        "px_per_mm": 10.2,
        "inset_mm": 2.5,
    },
    {
        "slug": "case-gb-pocket",
        "path": r"D:\RetroAvia\Stampa 3d\GBA\GB_POCKET_v8.stl",
        "kind": "stl",
        # Lato vuoto (POS), dritto in ALTO, angolo tondo Pocket in BASSO A SINISTRA, cerniera a DESTRA, ganci a SINISTRA
        "u_ax": 0, "u_sign": -1.0,
        "v_ax": 1, "v_sign": -1.0,
        "d_ax": 2, "d_sign": 1.0,
        "hinge_center_x": -6.9,
        "cut_min_x": -10.8,
        "px_per_mm": 10.8,
        "inset_mm": 2.4,
    },
]


def load_mesh(spec: dict) -> tuple[np.ndarray, np.ndarray]:
    if spec["kind"] == "3mf":
        with zipfile.ZipFile(spec["path"], "r") as z:
            mf = [n for n in z.namelist() if n.endswith(".model") and "Objects/" in n][0]
            root = ET.fromstring(z.read(mf))
            ns = {"m": "http://schemas.microsoft.com/3dmanufacturing/core/2015/02"}
            verts = np.array(
                [(float(v.attrib["x"]), float(v.attrib["y"]), float(v.attrib["z"])) for v in root.findall(".//m:vertex", ns)],
                dtype=np.float32,
            )
            tris = np.array(
                [(int(t.attrib["v1"]), int(t.attrib["v2"]), int(t.attrib["v3"])) for t in root.findall(".//m:triangle", ns)],
                dtype=np.int32,
            )
            return verts, tris
    else:
        with open(spec["path"], "rb") as f:
            f.read(80)
            ntri = struct.unpack("<I", f.read(4))[0]
            pts = np.empty((ntri * 3, 3), dtype=np.float32)
            for i in range(ntri):
                data = struct.unpack("<12fH", f.read(50))
                pts[i * 3] = data[3:6]
                pts[i * 3 + 1] = data[6:9]
                pts[i * 3 + 2] = data[9:12]
        tris = np.arange(ntri * 3, dtype=np.int32).reshape(-1, 3)
        return pts, tris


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
        d = math.hypot(px - ax, py - ay) if denom == 0 else abs(dy * px - dx * py + bx * ay - by * ax) / denom
        if d > max_d:
            max_d = d
            idx = i
    if max_d > eps:
        left = douglas_peucker(pts[: idx + 1], eps)
        right = douglas_peucker(pts[idx:], eps)
        return left[:-1] + right
    return [pts[0], pts[-1]]


def trace_contour(mask: np.ndarray, eps: float = 1.6) -> list[tuple[int, int]]:
    h, w = mask.shape
    ys, xs = np.where(mask)
    start_y = int(ys[0])
    start_x = int(xs[ys == start_y].min())
    dirs = [(-1, 0), (-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1)]
    contour: list[tuple[int, int]] = []
    cur = (start_x, start_y)
    back_dir = 0
    for step in range(h * w * 2):
        contour.append(cur)
        found = None
        for k in range(8):
            idx = (back_dir + k) % 8
            nx, ny = cur[0] + dirs[idx][0], cur[1] + dirs[idx][1]
            if 0 <= nx < w and 0 <= ny < h and mask[ny, nx]:
                found = (nx, ny)
                back_dir = (idx + 5) % 8
                break
        if found is None:
            break
        cur = found
        if cur == (start_x, start_y) and step > 10:
            break
    n = len(contour)
    half = n // 2
    p1 = douglas_peucker([(float(x), float(y)) for x, y in contour[: half + 1]], eps)
    p2 = douglas_peucker([(float(x), float(y)) for x, y in contour[half:]] + [(float(contour[0][0]), float(contour[0][1]))], eps)
    merged = p1[:-1] + p2[:-1]
    return [(int(round(x)), int(round(y))) for x, y in merged]


def largest_component(mask: np.ndarray) -> np.ndarray:
    """Mantiene solo il componente connesso più grande (la faccia piana principale del coperchio)."""
    # Riempi eventuali buchi interni piccoli (testo incassato) via close morfologico prima di cercare il contorno
    h, w = mask.shape
    vis = np.zeros_like(mask, dtype=bool)
    best_pts: list[tuple[int, int]] = []
    # Lavoriamo su scala 1/2 per velocità e poi riportiamo
    ds = mask[::2, ::2]
    dh, dw = ds.shape
    vis_ds = np.zeros_like(ds, dtype=bool)
    for y in range(dh):
        for x in range(dw):
            if ds[y, x] and not vis_ds[y, x]:
                stack = [(y, x)]
                vis_ds[y, x] = True
                pts = []
                while stack:
                    py, px = stack.pop()
                    pts.append((px, py))
                    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        ny, nx = py + dy, px + dx
                        if 0 <= ny < dh and 0 <= nx < dw and ds[ny, nx] and not vis_ds[ny, nx]:
                            vis_ds[ny, nx] = True
                            stack.append((ny, nx))
                if len(pts) > len(best_pts):
                    best_pts = pts
    if not best_pts:
        return mask
    # Trova bbox del componente principale per filtrare eventuali pezzetti su ganci/cerniere
    xs = [p[0] * 2 for p in best_pts]
    ys = [p[1] * 2 for p in best_pts]
    out = np.zeros_like(mask, dtype=bool)
    x0, x1 = max(0, min(xs) - 2), min(w, max(xs) + 3)
    y0, y1 = max(0, min(ys) - 2), min(h, max(ys) + 3)
    out[y0:y1, x0:x1] = mask[y0:y1, x0:x1]
    return out


def rasterize_case(spec: dict):
    verts_raw, tris_raw = load_mesh(spec)
    full_depth_mm = round(float(verts_raw[:, spec["d_ax"]].max() - verts_raw[:, spec["d_ax"]].min()), 1)
    d_raw = verts_raw[:, spec["d_ax"]] - float(verts_raw[:, spec["d_ax"]].min())
    xc = spec["hinge_center_x"]
    keep_v = (verts_raw[:, 0] >= xc + 2.5) | ((verts_raw[:, 0] >= spec["cut_min_x"]) & (d_raw >= 9.0))
    tris = tris_raw[np.all(keep_v[tris_raw], axis=1)]

    u = verts_raw[:, spec["u_ax"]] * spec["u_sign"]
    v = verts_raw[:, spec["v_ax"]] * spec["v_sign"]
    d = verts_raw[:, spec["d_ax"]] * spec["d_sign"]
    pts3 = np.stack([u, v, d], axis=1)

    used_verts = pts3[tris.ravel()]
    u_min, u_max = float(used_verts[:, 0].min()), float(used_verts[:, 0].max())
    v_min, v_max = float(used_verts[:, 1].min()), float(used_verts[:, 1].max())
    d_min, d_max = float(used_verts[:, 2].min()), float(used_verts[:, 2].max())

    width_mm = round(u_max - u_min, 1)
    height_mm = round(v_max - v_min, 1)
    depth_mm = full_depth_mm

    ss = 2
    ppm = spec["px_per_mm"]
    pad_px = 8
    out_w = int(round((u_max - u_min) * ppm)) + pad_px * 2
    out_h = int(round((v_max - v_min) * ppm)) + pad_px * 2
    rw, rh = out_w * ss, out_h * ss
    r_ppm = ppm * ss
    r_pad = pad_px * ss

    zbuf = np.full((rh, rw), np.inf, dtype=np.float32)
    nbuf = np.zeros((rh, rw, 3), dtype=np.float32)
    flat_buf = np.zeros((rh, rw), dtype=bool)

    tv = pts3[tris]
    e1 = tv[:, 1] - tv[:, 0]
    e2 = tv[:, 2] - tv[:, 0]
    normals = np.cross(e1, e2)
    nlen = np.linalg.norm(normals, axis=1, keepdims=True)
    normals = normals / np.maximum(nlen, 1e-8)
    flip = normals[:, 2] > 0
    normals[flip] *= -1.0

    px = (tv[:, :, 0] - u_min) * r_ppm + r_pad
    py = (tv[:, :, 1] - v_min) * r_ppm + r_pad
    pz = tv[:, :, 2] - d_min

    for i in range(len(tris)):
        x0, x1, x2 = px[i]
        y0, y1, y2 = py[i]
        area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(area) < 0.05:
            continue

        bx0 = max(0, int(math.floor(min(x0, x1, x2))))
        bx1 = min(rw - 1, int(math.ceil(max(x0, x1, x2))))
        by0 = max(0, int(math.floor(min(y0, y1, y2))))
        by1 = min(rh - 1, int(math.ceil(max(y0, y1, y2))))
        if bx1 < bx0 or by1 < by0:
            continue

        gx = np.arange(bx0, bx1 + 1, dtype=np.float32)[None, :] + 0.5
        gy = np.arange(by0, by1 + 1, dtype=np.float32)[:, None] + 0.5

        w0 = (x1 - gx) * (y2 - gy) - (x2 - gx) * (y1 - gy)
        w1 = (x2 - gx) * (y0 - gy) - (x0 - gx) * (y2 - gy)
        w2 = (x0 - gx) * (y1 - gy) - (x1 - gx) * (y0 - gy)

        if area > 0:
            inside = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        else:
            inside = (w0 <= 1e-4) & (w1 <= 1e-4) & (w2 <= 1e-4)

        if not np.any(inside):
            continue

        inv_area = 1.0 / area
        z_interp = (w0 * pz[i, 0] + w1 * pz[i, 1] + w2 * pz[i, 2]) * inv_area
        sub_z = zbuf[by0 : by1 + 1, bx0 : bx1 + 1]
        hit = inside & (z_interp < sub_z)
        if not np.any(hit):
            continue

        sub_z[hit] = z_interp[hit]
        sub_n = nbuf[by0 : by1 + 1, bx0 : bx1 + 1]
        sub_n[hit] = normals[i]
        # Considera faccia superiore piana tutto ciò che è entro 0.9mm dal piatto di stampa
        # (include eventuali micro-loghi incisi sul modello 3MF grezzo, rendendo il coperchio liscio e pronto per grafiche custom)
        if pz[i].max() < 0.95:
            sub_f = flat_buf[by0 : by1 + 1, bx0 : bx1 + 1]
            sub_f[hit] = True

    fg = np.isfinite(zbuf)
    z_clean = np.where(fg, zbuf, 0.0)

    # Appiattisci visivamente i micro-loghi pre-incisi (profondità <= 0.9mm) sul coperchio
    # mantenendo intatti smussi, cerniere e ganci (> 0.9mm o sul bordo esterno)
    lid_plateau_raw = fg & (z_clean < 0.95)
    # Riempi buchi chiusi del plateau via closing morfologico
    plateau_pil = Image.fromarray(np.where(lid_plateau_raw, 255, 0).astype(np.uint8), "L")
    plateau_closed = plateau_pil.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9))
    # Erodi di 0.8mm per non toccare lo smusso perimetrale vero
    plateau_inner = np.asarray(plateau_closed.filter(ImageFilter.MinFilter(11))) > 128
    nbuf[plateau_inner] = np.array([0.0, 0.0, -1.0], dtype=np.float32)
    z_clean[plateau_inner] = 0.0

    key_dir = np.array([-0.32, -0.45, -0.83], dtype=np.float32)
    key_dir /= np.linalg.norm(key_dir)
    fill_dir = np.array([0.40, 0.30, -0.86], dtype=np.float32)
    fill_dir /= np.linalg.norm(fill_dir)

    ndotl1 = np.clip(np.sum(nbuf * key_dir[None, None, :], axis=2), 0.0, 1.0)
    ndotl2 = np.clip(np.sum(nbuf * fill_dir[None, None, :], axis=2), 0.0, 1.0)

    view_dir = np.array([0.0, 0.0, -1.0], dtype=np.float32)
    hvec = key_dir + view_dir
    hvec /= np.linalg.norm(hvec)
    spec_hl = np.clip(np.sum(nbuf * hvec[None, None, :], axis=2), 0.0, 1.0) ** 22

    ao = np.clip(1.0 - (z_clean / 14.0) * 0.35, 0.60, 1.0)

    # Micro-texture piatto PEI Bambu Lab A1 sull'intera area piana del coperchio
    rng = np.random.default_rng(42)
    noise_fine = rng.normal(0.0, 1.0, (rh, rw)).astype(np.float32)
    noise_coarse = np.asarray(
        Image.fromarray(np.clip(noise_fine * 32 + 128, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.4)),
        dtype=np.float32,
    )
    pei_grain = (noise_fine * 0.45 + (noise_coarse - 128.0) / 32.0 * 0.55) * 0.028
    pei_mask = plateau_inner.astype(np.float32)

    lum = (0.48 + 0.36 * ndotl1 + 0.14 * ndotl2 + 0.08 * spec_hl) * ao + pei_grain * pei_mask
    lum = np.clip(lum * 238.0, 35.0, 248.0)

    rgba_ss = np.zeros((rh, rw, 4), dtype=np.uint8)
    rgba_ss[..., 0] = np.clip(lum * 0.99, 0, 255).astype(np.uint8)
    rgba_ss[..., 1] = np.clip(lum * 0.995, 0, 255).astype(np.uint8)
    rgba_ss[..., 2] = np.clip(lum * 1.01, 0, 255).astype(np.uint8)
    rgba_ss[..., 3] = np.where(fg, 255, 0).astype(np.uint8)

    base_img = Image.fromarray(rgba_ss, "RGBA").resize((out_w, out_h), Image.LANCZOS)

    # Calcola maschera clipArea esatta sulla superficie piana interna (inset pulito 2.4mm dallo smusso)
    flat_img = plateau_closed.resize((out_w, out_h), Image.BILINEAR)
    inset_px = max(4, int(round(spec["inset_mm"] * ppm)))
    eroded = flat_img.filter(ImageFilter.MinFilter(inset_px * 2 + 1))
    eroded_mask = largest_component(np.asarray(eroded) > 128)
    clip_pts = trace_contour(eroded_mask, eps=1.5)

    return base_img, clip_pts, {"width": width_mm, "height": height_mm, "depth": depth_mm}


def main() -> None:
    os.makedirs(os.path.dirname(QA_PATH), exist_ok=True)
    qa_tiles = []
    sample_tints = [
        (34, 168, 84),    # Verde Smeraldo
        (29, 85, 184),    # Blu Cobalto
        (184, 29, 36),    # Rosso Cremisi
        (212, 166, 56),   # Oro Seta
    ]

    for idx, spec in enumerate(CASES):
        slug = spec["slug"]
        out_dir = os.path.join(REPO_ROOT, "public", "products", slug)
        os.makedirs(out_dir, exist_ok=True)

        base_img, clip_pts, dims = rasterize_case(spec)
        base_path = os.path.join(out_dir, "base.webp")
        base_img.save(base_path, "WEBP", quality=94, method=6)

        thumb_img = base_img.copy()
        thumb_img.thumbnail((480, 480), Image.LANCZOS)
        thumb_img.save(os.path.join(out_dir, "thumb.webp"), "WEBP", quality=88, method=6)

        subprocess.run(
            [sys.executable, os.path.join(REPO_ROOT, "scripts", "genera-ombre.py"), base_path, os.path.join(out_dir, "shading.webp"), "--forza", "0.60"],
            check=True,
        )
        subprocess.run(
            [sys.executable, os.path.join(REPO_ROOT, "scripts", "genera-anteprime-social.py"), base_path, os.path.join(out_dir, "social.jpg")],
            cwd=REPO_ROOT,
            check=True,
        )

        print(f"\n=== {slug} ===")
        print(f"CANVAS: {base_img.width} x {base_img.height}")
        print(f"DIMS_MM: {dims}")
        print(f"CLIP_POINTS ({len(clip_pts)}): {clip_pts}")

        tint = sample_tints[idx % len(sample_tints)]
        arr = np.asarray(base_img).astype(np.float32)
        tinted = arr.copy()
        tinted[..., 0] = np.clip(arr[..., 0] * (tint[0] / 225.0), 0, 255)
        tinted[..., 1] = np.clip(arr[..., 1] * (tint[1] / 225.0), 0, 255)
        tinted[..., 2] = np.clip(arr[..., 2] * (tint[2] / 225.0), 0, 255)
        tile_case = Image.fromarray(tinted.astype(np.uint8), "RGBA")

        mask = Image.new("L", base_img.size, 0)
        ImageDraw.Draw(mask).polygon(clip_pts, fill=125)
        gold_overlay = Image.new("RGBA", base_img.size, (242, 188, 82, 255))
        tile_case.paste(gold_overlay, (0, 0), mask)
        ImageDraw.Draw(tile_case).polygon(clip_pts, outline=(255, 50, 50, 240), width=4)

        tile = Image.new("RGB", (760, 760), (18, 14, 12))
        tile_fit = tile_case.copy()
        tile_fit.thumbnail((680, 680), Image.LANCZOS)
        tile.paste(tile_fit, ((760 - tile_fit.width) // 2, (760 - tile_fit.height) // 2), tile_fit)
        qa_tiles.append(tile)

    grid = Image.new("RGB", (1520, 1520), (12, 10, 9))
    for i, t in enumerate(qa_tiles):
        grid.paste(t, ((i % 2) * 760, (i // 2) * 760))
    grid.save(QA_PATH, "PNG")
    print("\nSaved QA 2x2 grid to", QA_PATH)


if __name__ == "__main__":
    main()
