#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""الدفع الآمن: يفحص كل السكربتات الأول، ومايدفعش لو فيه سكربت مكسور.

ليه: 2026-12-28 11:23 م وصل بناء فيه SyntaxError لموبايل عميل حقيقي.
pre-push hook مش شغال في البيئة اللي بنشتغل فيها (core.hooksPath=/dev/null)،
فالحارس هنا: بنستدعي الفحص وبعده الدفع، في نفس الأمر.

الاستخدام:
  python3 tools/safe-push.py                 # يفحص ثم يدفع HEAD إلى main
  python3 tools/safe-push.py --changed-only  # فحص الملفات المتغيّرة بس (أسرع)
  python3 tools/safe-push.py --branch other  # يدفع لفرع تاني

الخروج: 0 اتدفع · 1 الفحص فشل (مافيش دفع) · 2 الدفع نفسه فشل
"""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main(argv):
    branch = 'main'
    check_args = ['--all']
    if '--changed-only' in argv:
        check_args = ['--changed-only']
    if '--branch' in argv:
        branch = argv[argv.index('--branch') + 1]

    print('safe-push: فحص السكربتات…')
    r = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'check-inline-js.py')] + check_args,
                       cwd=ROOT)
    if r.returncode != 0:
        print('safe-push: الفحص فشل — مافيش دفع. صلّح السكربتات الأول.')
        return 1

    cmd = ['git', 'push', 'origin', 'HEAD:%s' % branch]
    print('safe-push: %s' % ' '.join(cmd))
    p = subprocess.run(cmd, cwd=ROOT)
    if p.returncode != 0:
        print('safe-push: الدفع نفسه فشل (الريبو اتغيّر؟ اعمل fetch/rebase وجرّب تاني).')
        return 2
    print('safe-push: تم الدفع.')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
