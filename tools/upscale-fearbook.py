"""
upscale-fearbook.py — Upscale toutes les 40 doubles-pages du Digital Fearbook en 2x HD
(1950x1280, Lanczos + UnsharpMask + léger contraste) pour une netteté maximale dans le navigateur.
"""
import glob
import os
from PIL import Image, ImageEnhance, ImageFilter

FEARBOOK_DIR = os.path.abspath("site/assets/fearbook-pages")
files = sorted(glob.glob(os.path.join(FEARBOOK_DIR, "*.jpg")))

count = 0
for path in files:
    with Image.open(path) as im:
        im = im.convert("RGB")
        w, h = im.size
        # Ne pas ré-upscaler si déjà >= 1800px de large
        if w < 1800:
            im = im.resize((w * 2, h * 2), Image.Resampling.LANCZOS)
            # Netteté propre adaptée au style BD / vectoriel Monster High (sans halo)
            im = im.filter(ImageFilter.UnsharpMask(radius=1.35, percent=135, threshold=3))
            im = ImageEnhance.Contrast(im).enhance(1.04)
            im.save(path, format="JPEG", quality=95, subsampling=0, optimize=True)
            count += 1

print(f"Upscaled {count}/{len(files)} Fearbook spreads to 2x HD (1950x1280, Q95).")
