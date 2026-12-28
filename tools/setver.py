#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""مصدر واحد لأرقام نسخ الملفات (cache-busting).

الاستخدام:
  python3 tools/setver.py                 # يطبّق الأرقام اللي في sitever.json على كل صفحات HTML
  python3 tools/setver.py app 20261228a   # يغيّر رقم app.js ويطبّقه على كل الصفحات

أي build (زي blog/build.py) بينادي apply_versions() في الآخر، فالملفات المولّدة
بتطلع بالرقم الحالي بدل رقم قديم متجمّد جوه السكربت.
"""
import io
import json
import os
import re
import sys

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VER_FILE = os.path.join(SITE, 'sitever.json')
ASSETS = {'app': 'app.js', 'auth': 'auth.js', 'i18n': 'i18n.js',
          'css': 'styles.css', 'ordertext': 'ordertext.js',
          # 2026-12-28: الخمسة دول كانوا بتوكن ثابت (v=1 / v=3) — أي تعديل فيهم كان بياخد
          # لحد ٤ ساعات عند العميل (كاش الحافة max-age=14400). دلوقتي بيت bump مع كل تعديل،
          # وأهمهم errlog.js: لو إصلاح فيه ميوصلش، بنفتكر إن مفيش أخطاء وهي موجودة.
          'errlog': 'errlog.js', 'src': 'src.js', 'consent': 'consent.js',
          'ga': 'ga.js', 'fbpixel': 'fbpixel.js'}
SKIP_DIRS = {'admin-web', 'node_modules', '.git', 'preview', '_maintenance'}
# download.html بيملكه سكربت الإصدار: هو اللي بيرفع ?v= بتاع app.js/styles.css عليه
# عشان كاش صفحة التحميل يتكسر مع كل إصدار. أي build يكتب عليه بيرجّع التوكنات
# لقيم أقدم وده بيخلّي المتصفح يستخدم نسخة قديمة ويكسر تحديث التطبيق عند العميل.
# 2026-12-28: download.html بقى زي أي صفحة — سكربت الإصدار اللي كان بيديره اتشال،
# وسابه بنسخ قديمة (app.js eg4 / styles ct6) فالعملاء كانوا بياخدوا نسخة قديمة.
SKIP_FILES = set()


def load():
    with io.open(VER_FILE, encoding='utf-8') as f:
        return json.load(f)


def save(d):
    with io.open(VER_FILE, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write('\n')


def apply_versions(versions=None, verbose=True):
    """يحدّث ?v= لكل الأصول في كل صفحات HTML — بيرجّع عدد الملفات اللي اتغيّرت."""
    v = versions or load()
    pats = {k: re.compile(r'(%s\?v=)[0-9A-Za-z._-]+' % re.escape(fn)) for k, fn in ASSETS.items()}
    changed = 0
    for root, dirs, files in os.walk(SITE):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for name in files:
            if not name.endswith('.html') or name in SKIP_FILES:
                continue
            p = os.path.join(root, name)
            s = io.open(p, encoding='utf-8', errors='ignore').read()
            o = s
            for k, rx in pats.items():
                if v.get(k):
                    s = rx.sub(lambda m, val=v[k]: m.group(1) + val, s)
            if s != o:
                io.open(p, 'w', encoding='utf-8').write(s)
                changed += 1
    if verbose:
        print('setver: updated %d html files' % changed)
    return changed


def main(argv):
    d = load()
    if len(argv) >= 3:
        key, val = argv[1], argv[2]
        if key not in ASSETS:
            print('unknown asset: %s (choose: %s)' % (key, ', '.join(ASSETS)), file=sys.stderr)
            return 2
        d[key] = val
        save(d)
        print('setver: %s -> %s' % (key, val))
    apply_versions(d)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
