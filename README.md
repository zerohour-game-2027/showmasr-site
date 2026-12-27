# showmasr-site
ShowMasr store website

## فحص قبل الدفع (pre-push)

قبل أي دفع لازم السكربتات كلها تتقرأ صح — صفحة فيها سكربت مكسور وصلت موبايل عميل مرة (2026-12-28 11:23 م).

```bash
python3 tools/check-inline-js.py --install-hook   # مرة واحدة في كل نسخة من الريبو
```

بعد كده كل `git push` بيعدي على الفحص، ولو أي سكربت داخلي في أي صفحة أو أي ملف `.js` مش بيتقرأ الدفع بيتوقف.
للفحص اليدوي: `python3 tools/check-inline-js.py` (كله) أو `--changed-only` (اللي اتغيّر عن origin/main بس).

في البيئة اللي بنشتغل فيها `core.hooksPath=/dev/null` فالـhook مش بيتنفّذ. عشان كده الدفع بيتم بالأمر ده:

```bash
python3 tools/safe-push.py        # يفحص السكربتات كلها، وبعدين يدفع HEAD إلى main
```
