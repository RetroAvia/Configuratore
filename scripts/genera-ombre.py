"""
Genera la "mappa delle ombre" di un prodotto (vedi `shadingImage` in
`src/types/product.ts`).

La mappa è una versione in scala di grigi della foto del prodotto,
normalizzata in modo che la plastica "piatta" sia (quasi) bianca: nel
configuratore viene moltiplicata sopra all'immagine del cliente, così
bordi, rilievi, fessure attorno ai tasti e ombre della scocca tornano
visibili anche sulla grafica personalizzata.

Uso (dalla cartella del progetto, serve Python 3 con Pillow e NumPy):

    python scripts/genera-ombre.py public/products/gba-color/base.webp public/products/gba-color/shading.webp

Opzioni:
    --forza 0.85   quanto sono marcate le ombre (0 = nessuna, 1 = piene)
    --riferimento 75  percentile di luminosità considerato "plastica piatta"

Va rigenerata solo se cambia la foto del prodotto. Le zone dei fori
(schermo, tasti) e quelle fuori dal prodotto non contano: il configuratore
applica la mappa solo dove c'è l'immagine del cliente.
"""

import argparse

import numpy as np
from PIL import Image, ImageFilter


def genera(sorgente: str, destinazione: str, forza: float, riferimento: float) -> None:
    foto = Image.open(sorgente).convert('RGBA')
    pixel = np.asarray(foto).astype(np.float32)
    luminosita = 0.2126 * pixel[..., 0] + 0.7152 * pixel[..., 1] + 0.0722 * pixel[..., 2]
    opaco = pixel[..., 3] > 250

    livello_piatto = float(np.percentile(luminosita[opaco], riferimento))
    ombra = np.clip(luminosita / livello_piatto, 0.0, 1.0)
    ombra = 1.0 - forza * (1.0 - ombra)
    # Fuori dal prodotto la mappa è bianca (moltiplicare per il bianco non cambia nulla).
    ombra[pixel[..., 3] < 8] = 1.0

    mappa = Image.fromarray(np.round(ombra * 255).astype(np.uint8), mode='L')
    # Un filo di sfocatura toglie la grana della foto senza perdere i dettagli.
    mappa = mappa.filter(ImageFilter.GaussianBlur(radius=0.8))
    mappa.convert('RGB').save(destinazione, 'WEBP', quality=80, method=6)
    print(f'{destinazione}: {mappa.width}×{mappa.height}, plastica piatta = {livello_piatto:.0f}/255')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Genera la mappa delle ombre di un prodotto.')
    parser.add_argument('sorgente', help='foto del prodotto (es. public/products/gba-color/base.webp)')
    parser.add_argument('destinazione', help='file da creare (es. public/products/gba-color/shading.webp)')
    parser.add_argument('--forza', type=float, default=0.85)
    parser.add_argument('--riferimento', type=float, default=75)
    args = parser.parse_args()
    genera(args.sorgente, args.destinazione, args.forza, args.riferimento)
