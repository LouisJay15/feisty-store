"""Make WebP copies of every photo at 360, 540 and 720 px wide, plus full size (brief, sections 10 and 16).

The generator turns each <img src="...jpg"> into a <picture> with these as a WebP srcset; the JPG
stays as the fallback. Run it again whenever a photo in site/assets/img/ changes:

    python3 images.py
"""
import glob
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(HERE, '..', 'site', 'assets', 'img')
WIDTHS = (360, 540, 720)
QUALITY = 80


def widths_for(width):
    return [w for w in WIDTHS if w < width] + [width]


def main():
    total_jpg = total_webp = 0
    for path in sorted(glob.glob(os.path.join(IMG, '*.jpg'))):
        stem = os.path.splitext(os.path.basename(path))[0]
        im = Image.open(path)
        im.load()
        total_jpg += os.path.getsize(path)
        for w in widths_for(im.width):
            out = os.path.join(IMG, f'{stem}-{w}.webp')
            h = round(im.height * w / im.width)
            (im if w == im.width else im.resize((w, h), Image.LANCZOS)).save(out, 'WEBP', quality=QUALITY, method=6)
            if w == im.width:
                total_webp += os.path.getsize(out)
            print(f'{os.path.basename(out):36} {w}x{h} {os.path.getsize(out) // 1024} KB')
    print(f'full-size JPG {total_jpg // 1024} KB -> full-size WebP {total_webp // 1024} KB')


if __name__ == '__main__':
    main()
