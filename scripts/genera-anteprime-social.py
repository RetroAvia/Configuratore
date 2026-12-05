"""
Genera l'immagine di anteprima per i social (Open Graph, 1200 × 630) di un
prodotto: la foto del prodotto su sfondo scuro RetroAvia, con il logo in
basso a destra. È l'immagine che compare quando il link di un prodotto
viene condiviso su WhatsApp, Instagram, Facebook, Telegram...

Uso (dalla cartella del progetto, serve Python 3 con Pillow):

    python scripts/genera-anteprime-social.py public/products/gba-color/base.webp public/products/gba-color/social.jpg

Poi indica il file nel campo `socialImage` del prodotto (src/data/products/).
"""

import argparse

from PIL import Image, ImageDraw, ImageFilter

LARGHEZZA, ALTEZZA = 1200, 630
SFONDO = (18, 14, 12)
BAGLIORE = (232, 176, 75)
LOGO = 'public/icon-512.png'


def genera(sorgente: str, destinazione: str) -> None:
    tela = Image.new('RGB', (LARGHEZZA, ALTEZZA), SFONDO)

    # Bagliore caldo dietro al prodotto.
    bagliore = Image.new('L', (LARGHEZZA, ALTEZZA), 0)
    ImageDraw.Draw(bagliore).ellipse((260, 40, 940, 590), fill=120)
    bagliore = bagliore.filter(ImageFilter.GaussianBlur(120))
    tela.paste(Image.new('RGB', tela.size, BAGLIORE), (0, 0), bagliore.point(lambda v: int(v * 0.45)))

    # Prodotto centrato, con un'ombra morbida sotto.
    prodotto = Image.open(sorgente).convert('RGBA')
    prodotto.thumbnail((880, 540), Image.LANCZOS)
    x = (LARGHEZZA - prodotto.width) // 2
    y = (ALTEZZA - prodotto.height) // 2
    ombra = Image.new('L', tela.size, 0)
    ombra.paste(prodotto.getchannel('A'), (x, y + 18))
    ombra = ombra.filter(ImageFilter.GaussianBlur(22)).point(lambda v: int(v * 0.6))
    tela.paste(Image.new('RGB', tela.size, (0, 0, 0)), (0, 0), ombra)
    tela.paste(prodotto, (x, y), prodotto)

    # Logo in basso a destra.
    logo = Image.open(LOGO).convert('RGBA')
    logo.thumbnail((120, 120), Image.LANCZOS)
    tela.paste(logo, (LARGHEZZA - logo.width - 36, ALTEZZA - logo.height - 30), logo)

    tela.save(destinazione, 'JPEG', quality=85, optimize=True, progressive=True)
    print(f'{destinazione}: {LARGHEZZA}×{ALTEZZA}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="Genera l'anteprima social di un prodotto.")
    parser.add_argument('sorgente', help='foto del prodotto (es. public/products/gba-color/base.webp)')
    parser.add_argument('destinazione', help='file da creare (es. public/products/gba-color/social.jpg)')
    args = parser.parse_args()
    genera(args.sorgente, args.destinazione)
