#!/usr/bin/env bash
# فحص آلي بعد كل نشر — الملفات المهمة لازم تكون شغالة على الدومين الحي.
#
# بيحرس اللي اتكسر يوم ٣٠ ديسمبر ٢٠٢٦: نشرات الموقع طلعت من غير مجلد av/
# (صور العملاء) فالصور بقت ٤٠٤ من غير ما حد ياخد باله.
#
# الاستخدام:
#   bash tools/live-check.sh              # يفحص https://showmasr.com
#   BASE=https://showmasr-site.pages.dev bash tools/live-check.sh
#   bash tools/live-check.sh --quiet      # مفيش طباعة إلا لو فيه فشل
#
# بيرجع 0 لو كله سليم، و1 لو فيه أي بند واقع.

set -uo pipefail

BASE="${BASE:-https://showmasr.com}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
QUIET=0
[ "${1:-}" = "--quiet" ] && QUIET=1

total=0
failed=0
failures=""

say() { [ "$QUIET" = 1 ] || printf '%s\n' "$*"; }

# probe <label> <path-or-url> <expected content-type prefix>
probe() {
  local label="$1" target="$2" want="$3" url code size ctype cache
  case "$target" in
    http*) url="$target" ;;
    *) url="$BASE$target" ;;
  esac
  cache=""
  case "$target" in
    */apk/*|*.apk) cache="" ;;          # مفيش كاش-باستر على الملفات الكبيرة
    *) cache="?livecheck=$(date +%s)" ;;
  esac

  read -r code size ctype < <(curl -sSL -o /dev/null --max-time 40 \
      -w '%{http_code} %{size_download} %{content_type}' "$url$cache" 2>/dev/null | tr -s ' ')
  ctype="${ctype:-none}"
  total=$((total + 1))

  if [ "$code" = "200" ] && [ "$size" != "0" ] && [[ "$ctype" == "$want"* ]]; then
    printf 'سليم  %-46s %s · %s · %s بايت\n' "$label" "$code" "$ctype" "$size"
  else
    failed=$((failed + 1))
    printf 'واقع  %-46s %s · %s · %s بايت\n' "$label" "${code:-000}" "$ctype" "${size:-0}"
    failures="$failures
- $label → $url$cache : $code $ctype ${size:-0}B (المتوقع $want)"
  fi
}

say "فحص اللايف — $BASE — $(date '+%Y-%m-%d %H:%M:%S')"
say "=============================================================="

# ١) صفحات الموقع نفسه
say "── الموقع ──"
probe "/" "/" "text/html"
probe "/download.html" "/download.html" "text/html"
probe "/terms.html" "/terms.html" "text/html"

# ٢) صور العملاء av/ — دي اللي كسرت ٣٠ ديسمبر
say "── صور العملاء av/ ──"
av_files=$(cd "$ROOT" && find av -type f 2>/dev/null | sort | head -20)
if [ -z "$av_files" ]; then
  total=$((total + 1)); failed=$((failed + 1))
  printf 'واقع  %-46s المجلد مش موجود في المستودع\n' "av/ (المجلد)"
  failures="$failures
- av/ مش موجود في المستودع أصلاً"
else
  while IFS= read -r f; do
    [ -n "$f" ] && probe "/$f" "/$f" "image/"
  done <<< "$av_files"
fi

# ٣) صور المنتجات img/
say "── صور المنتجات img/ ──"
img_files=$(cd "$ROOT" && find img -type f 2>/dev/null | sort | awk 'NR % 220 == 1' | head -6)
if [ -z "$img_files" ]; then
  total=$((total + 1)); failed=$((failed + 1))
  printf 'واقع  %-46s المجلد مش موجود في المستودع\n' "img/ (المجلد)"
  failures="$failures
- img/ مش موجود في المستودع أصلاً"
else
  while IFS= read -r f; do
    [ -n "$f" ] && probe "/$f" "/$f" "image/"
  done <<< "$img_files"
fi

# ٤) ملف التحديث — اللينك اللي التطبيق فعلاً بينزّل منه
say "── تحديث التطبيق apk/ ──"
apk_url=$(curl -sS --max-time 30 "$BASE/release.json?livecheck=$(date +%s)" 2>/dev/null \
  | python3 -c "import json,sys;d=json.load(sys.stdin);print(d.get('apkUrl') or d.get('apk') or '')" 2>/dev/null)
if [ -z "$apk_url" ]; then
  total=$((total + 1)); failed=$((failed + 1))
  printf 'واقع  %-46s release.json مش مقروء أو مفيهوش apkUrl\n' "release.json"
  failures="$failures
- release.json مش مقروء أو مفيهوش apkUrl"
else
  probe "release.json → ${apk_url##*/}" "$apk_url" "application/vnd.android.package-archive"
fi

say "=============================================================="
if [ "$failed" = 0 ]; then
  say "النتيجة: $total بند — كله سليم ✓"
  exit 0
fi
say "النتيجة: $failed من $total بند واقع ✗"
printf '%s\n' "$failures"
exit 1
