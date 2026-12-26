#!/usr/bin/env python3
"""يولّد نسخ WebP خفيفة لكل صور img/ (w400 للكروت، w900 للبانرات وصفحة المنتج).
المسار: نفس مكان الأصل + لاحقة -w400.webp / -w900.webp، فالرابط يتشتق من الأصل مباشرة."""
import os, sys
from PIL import Image
WIDTHS = [(400, 78), (900, 80)]
root = 'img'
made = skipped = 0
for dp, dn, fs in os.walk(root):
    for f in fs:
        low = f.lower()
        if not low.endswith(('.jpg', '.jpeg', '.png', '.webp')):
            continue
        if low.endswith(('-w400.webp', '-w900.webp')):
            continue
        src = os.path.join(dp, f)
        base = os.path.splitext(src)[0]
        for w, q in WIDTHS:
            out = '%s-w%d.webp' % (base, w)
            if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src):
                skipped += 1
                continue
            try:
                im = Image.open(src)
                im.load()
                if im.mode in ('RGBA', 'LA', 'P'):
                    im = im.convert('RGBA')
                    bg = Image.new('RGB', im.size, (255, 255, 255))
                    bg.paste(im, mask=im.split()[-1])
                    im = bg
                else:
                    im = im.convert('RGB')
                if im.width > w:
                    im = im.resize((w, max(1, round(im.height * w / im.width))), Image.LANCZOS)
                im.save(out, 'WEBP', quality=q, method=6)
                made += 1
            except Exception as e:
                print('FAIL', src, e)
print('made', made, 'skipped', skipped)
