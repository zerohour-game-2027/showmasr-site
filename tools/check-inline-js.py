#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""حارس قبل الدفع: يتأكد إن كل سكربت داخلي في كل صفحة — وكل ملف .js — بيتقرأ صح.

ليه: 2026-12-28 الساعة 11:23 مساءً وصل بناء بصفحات فيها سكربت مكسور (SyntaxError) ووصل لموبايل
عميل حقيقي. الفحص ده بيمسك الغلطة قبل ما تطلع.

الاستخدام:
  python3 tools/check-inline-js.py              # كل صفحات وملفات الريبو
  python3 tools/check-inline-js.py --changed-only   # اللي اتغيّر عن origin/main بس (أسرع)
  python3 tools/check-inline-js.py --install-hook   # يثبّت نفسه كـpre-push في الـclone ده

الخروج: 0 سليم · 1 فيه سكربت مكسور · 2 مفيش node
"""
import io
import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {'.git', 'apk', 'node_modules', '__pycache__'}
# مش صفحات: قصاصات صيانة ومسوّدات تصميم — مش بتتنشر كصفحات
SKIP_TOP = {'_maintenance', 'concepts'}
SCRIPT_RE = re.compile(r'<script\b([^>]*)>(.*?)</script\s*>', re.I | re.S)

HOOK = """#!/bin/sh
# حارس قبل الدفع — يتثبّت بـ: python3 tools/check-inline-js.py --install-hook
# بيمنع الدفع لو أي سكربت داخلي في أي صفحة أو أي ملف .js مش بيتقرأ.
python3 tools/check-inline-js.py --all
if [ $? -ne 0 ]; then
  echo "pre-push: فحص السكربتات فشل — الدفع اتوقف. صلّح الغلطة فوق وبعدين ادفع."
  exit 1
fi
"""


def tracked(*patterns):
    try:
        out = subprocess.run(['git', '-C', ROOT, 'ls-files'] + list(patterns),
                             capture_output=True, text=True, check=True).stdout
        return [os.path.join(ROOT, p) for p in out.split('\n') if p.strip()]
    except Exception:
        files = []
        for dp, dn, fn in os.walk(ROOT):
            dn[:] = [d for d in dn if d not in SKIP_DIRS]
            for f in fn:
                if any(f.endswith(p.lstrip('*')) for p in patterns):
                    files.append(os.path.join(dp, f))
        return files


def changed_since_main():
    try:
        out = subprocess.run(['git', '-C', ROOT, 'diff', '--name-only', 'origin/main', '--'],
                             capture_output=True, text=True, check=True).stdout
        names = [p for p in out.split('\n') if p.strip()]
        out2 = subprocess.run(['git', '-C', ROOT, 'ls-files', '--others', '--exclude-standard'],
                              capture_output=True, text=True).stdout
        names += [p for p in out2.split('\n') if p.strip()]
        return [os.path.join(ROOT, p) for p in names if p.endswith(('.html', '.js'))]
    except Exception:
        return []


def node_check(code, label, tmpdir):
    fd, path = tempfile.mkstemp(suffix='.js', dir=tmpdir)
    with os.fdopen(fd, 'w', encoding='utf-8') as f:
        f.write(code)
    r = subprocess.run(['node', '--check', path], capture_output=True, text=True)
    os.unlink(path)
    if r.returncode == 0:
        return None
    err = (r.stderr or '').strip().splitlines()
    msg = ' / '.join(x for x in err[:3] if x.strip())
    return '%s: %s' % (label, msg[:300])


def main(argv):
    if '--install-hook' in argv:
        hooks = os.path.join(ROOT, '.git', 'hooks')
        os.makedirs(hooks, exist_ok=True)
        dst = os.path.join(hooks, 'pre-push')
        with io.open(dst, 'w', encoding='utf-8', newline='\n') as f:
            f.write(HOOK)
        os.chmod(dst, 0o755)
        print('installed: %s' % dst)
        return 0

    if not subprocess.run(['node', '--version'], capture_output=True).returncode == 0:
        print('check-inline-js: node مش موجود — الفحص محتاج node --check')
        return 2

    quiet = '--quiet' in argv
    files = changed_since_main() if '--changed-only' in argv else tracked('*.html', '*.js')
    def keep(f):
        parts = os.path.relpath(f, ROOT).split(os.sep)
        return os.path.exists(f) and parts[0] not in SKIP_TOP and not any(p in SKIP_DIRS for p in parts[:-1])
    files = [f for f in files if keep(f)]

    problems = []
    checked_pages = checked_blocks = checked_js = 0
    with tempfile.TemporaryDirectory() as tmpdir:
        for path in files:
            rel = os.path.relpath(path, ROOT)
            if path.endswith('.js'):
                checked_js += 1
                p = node_check(io.open(path, encoding='utf-8').read(), rel, tmpdir)
                if p:
                    problems.append(p)
                continue
            checked_pages += 1
            html = io.open(path, encoding='utf-8', errors='replace').read()
            for i, m in enumerate(SCRIPT_RE.finditer(html)):
                attrs, body = m.group(1) or '', m.group(2) or ''
                if re.search(r'\bsrc\s*=', attrs, re.I):
                    continue
                if not body.strip():
                    continue
                if re.search(r'type\s*=\s*["\']?application/ld\+json', attrs, re.I):
                    try:
                        json.loads(body)
                    except Exception as e:
                        problems.append('%s: block %d (JSON-LD): %s' % (rel, i + 1, str(e)[:160]))
                    continue
                if re.search(r'type\s*=\s*["\']?text/(template|x-)', attrs, re.I):
                    continue
                checked_blocks += 1
                p = node_check(body, '%s: block %d' % (rel, i + 1), tmpdir)
                if p:
                    problems.append(p)

    if problems:
        print('check-inline-js: %d مشكلة في %d صفحة + %d ملف js (%d سكربت داخلي)'
              % (len(problems), checked_pages, checked_js, checked_blocks))
        for p in problems[:40]:
            print('  ✗ ' + p)
        if len(problems) > 40:
            print('  … و%d كمان' % (len(problems) - 40))
        return 1
    if not quiet:
        print('check-inline-js: سليم — %d صفحة · %d سكربت داخلي · %d ملف js'
              % (checked_pages, checked_blocks, checked_js))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
