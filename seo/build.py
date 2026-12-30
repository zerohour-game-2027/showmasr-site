#!/usr/bin/env python3
"""Prerender static product (/p/<id>.html) and category (/c/<g>.html) pages."""
import io, json, os, sys, html, re, glob, datetime, time, urllib.request, urllib.error
from urllib.parse import quote

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SB = 'https://lxurfcqzxcszkodlatls.supabase.co'
KEY = os.environ.get('SUPABASE_KEY') or 'sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6'
BASE = 'https://showmasr.com'
IMG = BASE + '/img/'
COVER_BASE = BASE + '/img/'
COVERS = {'g-box','g-bags','g-couche','g-cards','g-sticker','g-zipper','g-brochure'}
GROUP_IMG = {}   # gid -> image_url من جدول product_groups (نفس اللي التطبيق بيعرضه)

# ---------- التقييمات (قراءة عامة من view، عرض بس — مفيش أي كتابة من الموقع) ----------
REVIEWS = {}   # product_id -> list of {rating, body, created_at, customer_name}
STAR_PATH = 'M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.8z'

def fetch_reviews():
    """sm_reviews_public = العرض العام المتفق عليه. صفر صفوف = منتج من غير تقييمات."""
    out = {}
    try:
        url = SB + '/rest/v1/sm_reviews_public?select=id,product_id,rating,body,created_at,customer_name&order=created_at.desc'
        req = urllib.request.Request(url, headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY})
        rows = json.loads(urllib.request.urlopen(req, timeout=60).read().decode())
    except Exception as e:
        print('reviews fetch failed: ' + str(e), file=sys.stderr)
        return out
    for r in rows:
        pid = str(r.get('product_id') or '').strip()
        try:
            rt = float(r.get('rating') or 0)
        except Exception:
            rt = 0.0
        if not pid or rt <= 0:
            continue
        out.setdefault(pid, []).append({'rating': rt,
                                        'body': str(r.get('body') or '').strip(),
                                        'at': str(r.get('created_at') or '')[:10],
                                        'name': str(r.get('customer_name') or '').strip()})
    return out

def _stars(value):
    """5 نجوم، الممتلئ على حسب القيمة (الكسور مش بتتحسب — بنعرض النجوم الكاملة بس)."""
    import math
    full = int(math.floor(float(value or 0) + 0.001))
    out = ''
    for i in range(1, 6):
        on = ' class="on"' if i <= full else ''
        out += '<svg viewBox="0 0 24 24" stroke-linejoin="round" stroke-linecap="round"%s><path d="%s"/></svg>' % (on, STAR_PATH)
    return '<div class="stars" aria-hidden="true">%s</div>' % out

def reviews_html(revs):
    """بلوك التقييمات: المتوسط + العدد + آخر ٥. بيرجع '' لو مفيش تقييمات (نسيب الحالة الفاضية زي ما هي)."""
    if not revs:
        return ''
    n = len(revs)
    avg = round(sum(x['rating'] for x in revs) / n, 1)
    items = ''
    for r in revs[:5]:
        items += ('<div class="rit"><div class="rh"><b>%s</b><span>%s</span></div>%s%s</div>'
                  % (esc(r['name'] or 'عميل شومصر'), esc(r['at']), _stars(r['rating']),
                     ('<p>%s</p>' % esc(r['body'])) if r['body'] else ''))
    return ('<div class="revs" id="revs" data-reviews="1"><h3>التقييمات</h3>'
            '<div class="rsum"><b class="ravg">%s</b>%s<span class="rcnt">%d تقييم</span></div>'
            '<div class="rlist">%s</div></div>' % (money_loc(avg), _stars(avg), n, items))

_VARCACHE = {}

def _variant_ok(u):
    """هل رابط النسخة موجود فعلًا؟ True/False، أو None لو الفحص نفسه فشل (منحكمش بالفشل)."""
    if u in _VARCACHE:
        return _VARCACHE[u]
    res = None
    try:
        if u.startswith('/'):
            if os.path.exists(os.path.join(SITE, u.lstrip('/'))):
                res = True
        if res is None:
            full = u if u.startswith('http') else ('https://showmasr.com' + u)
            req = urllib.request.Request(full, method='HEAD', headers={'User-Agent': 'showmasr-build'})
            r = urllib.request.urlopen(req, timeout=15)
            res = (getattr(r, 'status', 200) == 200)
    except urllib.error.HTTPError as e:
        res = False if int(getattr(e, 'code', 0) or 0) in (403, 404, 410) else None
    except Exception:
        res = None
    _VARCACHE[u] = res
    return res

def webp_missing(u):
    """True بس لو اتأكدنا إن النسخة مش موجودة. لو الفحص فشل بنسيب السلوك القديم."""
    return _variant_ok(u) is False

def opt_img(u, w=400):
    """رابط نسخة الـWebP المولّدة (-w400/-w900) لنفس الصورة، مع سيب الأصل لو مش قابل للتحويل."""
    import re as _re
    if not u:
        return u
    u = str(u)
    if u.startswith('data:') or u.lower().endswith('.webp') or '.svg' in u.lower():
        return u
    # 2026-12-30: مفيش نسخ -w400/-w900 تحت /m/img/ — الملف الأصلي هو اللي بيتقدم
    if str(u).startswith('/m/') or '/m/img/' in str(u):
        return u
    cand = _re.sub(r'\.(jpe?g|png)(\?.*)?$', lambda m: '-w%d.webp' % w + (m.group(2) or ''), u, flags=_re.I)
    # 2026-12-30: لو نسخة الـWebP مش موجودة على السيرفر، منطلبهاش خالص — نروح للأصل مباشرة
    # (كانت بتعمل 404 في كل زيارة وبعدين onerror يرجع للأصل، فالصورة كانت بتنزل بحجمها الكامل)
    if webp_missing(cand):
        return u
    return cand

def img_attrs(u):
    """onerror يرجع للأصل لو نسخة الـWebP مش موجودة."""
    return ' data-o="%s" onerror="this.onerror=null;this.src=this.dataset.o"' % esc(u)
STORAGE = SB + '/storage/v1/object/public/product-images/'

def storage_url(v):
    """صورة المنتج: رابط كامل زي ما هو، أو ملف موجود في img/، وإلا نجيبها من bucket المنتجات."""
    v = str(v or '').strip().lstrip('/')
    if not v:
        return ''
    if v.startswith('http'):
        return v
    if os.path.exists(os.path.join(SITE, 'img', v)):
        return IMG + v
    # 2026-12-30: صور المنتجات بمسار m/img/... بتتقدم من الموقع نفسه (ميرور الـWorker) بكاش طويل —
    # بنستخدمها محليًا بدل ما نحمّلها من سوبابيز (كانت بترجع 400 وبتكسر الصورة على الرئيسية).
    if v.startswith('m/img/'):
        return '/' + v
    return STORAGE + v

def api(path):
    # 2026-12-27: من غير cache-buster الـCDN بيرجّع رد قديم لنفس الـURL،
    # فالصفحات كانت بتتولّد من داتا مش مطابقة للحالي (منتج/قسم جديد مش بيظهر).
    url = SB + '/rest/v1/' + path
    req = urllib.request.Request(url, headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
                                               'Cache-Control': 'no-cache', 'Pragma': 'no-cache'})
    return json.loads(urllib.request.urlopen(req, timeout=60).read().decode())

def esc(s):
    return html.escape(str(s if s is not None else ''), quote=True)

def money(n):
    try: n = float(n)
    except Exception: return '0'
    if n == int(n): return str(int(n))
    return ('%.2f' % n).rstrip('0').rstrip('.')

def price_of(p):
    v = None
    for m in (p.get('product_materials') or []):
        if m.get('active') is False: continue
        for k, val in (m.get('prices') or {}).items():
            try: n = float(val)
            except Exception: continue
            if n > 0 and (v is None or n < v): v = n
    if v is None:
        try: v = float(p.get('base') or 0)
        except Exception: v = 0
    return v or 0

def image_of(p):
    imgs = p.get('images') or []
    if imgs:
        return storage_url(imgs[0])
    # غلاف القسم بس لو الصورة مرفوعة فعلاً — غير كده من غير طلب صورة
    return cover_of(p.get('group_id'))

def ld(obj, tag):
    return '<script type="application/ld+json" data-ld="%s">%s</script>' % (tag, json.dumps(obj, ensure_ascii=False))

TPL_TOKEN_RE = re.compile(r'\{\{([A-Z0-9_]+)\|(.*?)\}\}', re.S)

def fill_tpl(t, values=None):
    """بيستبدل {{NAME|الافتراضي}} في قالب صفحة المنتج.
    2026-12-28: القالب بقى ملف واحد في seo/templates/product.html، والقيم المتغيّرة لكل منتج
    (العنوان، الوصف، canonical، og، JSON-LD، بلوك المنتج) بتيجي من هنا. لو القيمة مش موجودة
    بيرجع الافتراضي المكتوب في القالب — فالبناء من غير قيم بيطلّع الصفحة العامة زي ما هي."""
    vals = values or {}
    return TPL_TOKEN_RE.sub(lambda m: vals.get(m.group(1), m.group(2)), t)

# 2026-12-28: صفحات /p/ بتترندر من الـWorker وقت الطلب — البناء مبقاش يكتبها.
WRITE_P_PAGES = False

HEAD_REPL = [
    ('<title>منتج — شومصر</title>', 'TITLE'),
    ('<meta name="description" content="منتج من شومصر — مقاسات وأسعار وحد أدنى للكمية.">', 'DESC'),
    ('<meta property="og:title" content="منتج — شومصر">', 'OGT'),
    ('<meta property="og:description" content="منتج من شومصر — مقاسات وأسعار وحد أدنى للكمية.">', 'OGD'),
    ('<meta name="twitter:title" content="منتج — شومصر">', 'TWT'),
    ('<meta name="twitter:description" content="منتج من شومصر — مقاسات وأسعار وحد أدنى للكمية.">', 'TWD'),
]
CAT_HEAD_REPL = [
    ('<title>قسم — شومصر</title>', 'TITLE'),
    ('<meta name="description" content="قسم من شومصر للتغليف والطباعة — مقاسات وأسعار وحد أدنى واضح للكمية.">', 'DESC'),
    ('<meta property="og:title" content="قسم — شومصر">', 'OGT'),
    ('<meta property="og:description" content="قسم من شومصر للتغليف والطباعة — مقاسات وأسعار وحد أدنى واضح للكمية.">', 'OGD'),
    ('<meta name="twitter:title" content="قسم — شومصر">', 'TWT'),
    ('<meta name="twitter:description" content="قسم من شومصر للتغليف والطباعة — مقاسات وأسعار وحد أدنى واضح للكمية.">', 'TWD'),
]

def set_head(t, reps, title, desc, url, image):
    for anchor, kind in reps:
        if anchor not in t: continue
        if kind == 'TITLE':   new = '<title>%s</title>' % esc(title)
        elif kind == 'DESC':  new = '<meta name="description" content="%s">' % esc(desc)
        elif kind == 'OGT':   new = '<meta property="og:title" content="%s">' % esc(title)
        elif kind == 'OGD':   new = '<meta property="og:description" content="%s">' % esc(desc)
        elif kind == 'TWT':   new = '<meta name="twitter:title" content="%s">' % esc(title)
        else:                 new = '<meta name="twitter:description" content="%s">' % esc(desc)
        t = t.replace(anchor, new, 1)
    t = t.replace('<link rel="canonical" href="https://showmasr.com/product.html">',
                  '<link rel="canonical" href="%s">' % esc(url), 1)
    t = t.replace('<link rel="canonical" href="https://showmasr.com/category.html">',
                  '<link rel="canonical" href="%s">' % esc(url), 1)
    t = t.replace('<meta property="og:url" content="https://showmasr.com/product.html">',
                  '<meta property="og:url" content="%s">' % esc(url), 1)
    t = t.replace('<meta property="og:url" content="https://showmasr.com/category.html">',
                  '<meta property="og:url" content="%s">' % esc(url), 1)
    # صفحات المنتج/القسم المولّدة بتتفهرس — بنشيل noindex بتاع القالب
    t = t.replace('<meta name="robots" content="noindex,follow">', '', 1)
    if image:
        t = t.replace('<meta property="og:image" content="https://showmasr.com/og-image.jpg">',
                      '<meta property="og:image" content="%s">' % esc(image), 1)
        t = t.replace('<meta name="twitter:image" content="https://showmasr.com/og-image.jpg">',
                      '<meta name="twitter:image" content="%s">' % esc(image), 1)
        # أبعاد og لازم تطابق الصورة الحقيقية (مش 1200×630 الثابتة)
        sz = local_image_size(image)
        if sz:
            t = t.replace('<meta property="og:image:width" content="1200">',
                          '<meta property="og:image:width" content="%d">' % sz[0], 1)
            t = t.replace('<meta property="og:image:height" content="630">',
                          '<meta property="og:image:height" content="%d">' % sz[1], 1)
    return t

def local_image_size(url):
    """أبعاد الصورة الحقيقية من الملف المحلي المطابق للرابط، أو None."""
    try:
        from PIL import Image
    except Exception:
        return None
    if not url or not url.startswith('https://showmasr.com/'):
        return None
    path = url[len('https://showmasr.com/'):].split('?')[0]
    if not os.path.exists(path):
        return None
    try:
        with Image.open(path) as im:
            return im.size
    except Exception:
        return None


REL_FIX = [('src="src.js?', 'src="/src.js?'), ('src="app.js?', 'src="/app.js?'), ('src="auth.js?', 'src="/auth.js?'),
           ('src="i18n.js?', 'src="/i18n.js?'), ('href="styles.css?', 'href="/styles.css?')]

def absolutize(t):
    for a, b in REL_FIX:
        t = t.replace(a, b)
    return t

def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with io.open(path, 'w', encoding='utf-8') as f:
        f.write(text)


# ---------------------------------------------------------------- home page
CATS = [('تغليف', 'التغليف'), ('طباعة', 'الطباعة'), ('دعاية', 'الدعاية')]
ICON = ('<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        'stroke-width="1.4"><path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z"/>'
        '<path d="M4 8.5 12 13l8-4.5M12 13v7"/></svg>')

def per_of(p):
    try:
        n = float(p.get('per') or 1)
    except Exception:
        n = 1.0
    return n if n > 1 else 1.0

def unit_label(p):
    per = per_of(p)
    u = esc(p.get('qty_unit') or 'قطعة')
    return (money_loc(per) + ' ' + u) if per > 1 else u

def money_loc(n):
    """Mirror of SM.money: round to 2dp, en-US thousands separators, no trailing zeros."""
    try: v = round(float(n or 0), 2)
    except Exception: v = 0.0
    if v == int(v): return '{:,}'.format(int(v))
    return ('{:,.2f}'.format(v)).rstrip('0').rstrip('.')

def bdi(s):
    """Mirror of SM.bdi: wrap numeric size runs (15 × 25 × 8) in <bdi dir=ltr>."""
    import re as _re
    return _re.sub(r'(\d+(?:\.\d+)?(?:\s*×\s*\d+(?:\.\d+)?)+)', r'<bdi dir="ltr">\1</bdi>', str(s if s is not None else ''))

def img_of(p):
    """نفس منطق storage_url: لينك كامل زي ما هو، ملف موجود في img/، وإلا من bucket المنتجات.
    (قبل كده كان بيفترض إن أي اسم ملف متكرر في img/ — وده كان بيعمل صورة 404 لما ترفع صورة جديدة.)"""
    if not p: return None
    return storage_url(p) or None

def cover_of(g):
    g = str(g or '').strip()
    u = GROUP_IMG.get(g)
    if u:
        return storage_url(u)
    if g in COVERS and os.path.exists(os.path.join(SITE, 'img', g + '.jpg')):
        return COVER_BASE + g + '.jpg'
    return None

AR_ONE = {'group': 'قسم واحد', 'product': 'منتج واحد'}
AR_TWO = {'group': 'قسمان', 'product': 'منتجين'}
AR_FEW = {'group': 'أقسام', 'product': 'منتجات'}
AR_MANY = {'group': 'قسمًا', 'product': 'منتجًا'}


def ar_count(n, kind):
    k = int(n or 0)
    if k == 1:
        return AR_ONE[kind]
    if k == 2:
        return AR_TWO[kind]
    if 3 <= k <= 10:
        return '%s %s' % (money_loc(k), AR_FEW[kind])
    return '%s %s' % (money_loc(k), AR_MANY[kind])


def n_attrs(p, key='name'):
    """اسم المنتج/القسم بأربع لغات في داتا أتريبيوتس — الواجهة بتختار اللغة من غير ترجمة آلية."""
    def g(k):
        v = p.get(k)
        return esc(str(v if v is not None else ''))
    return 'data-nar="%s" data-nen="%s" data-nfr="%s" data-nde="%s"' % (
        g(key), g(key + '_en'), g(key + '_fr'), g(key + '_de'))

def _n(v):
    try:
        f = float(v)
    except Exception:
        return ''
    return str(int(f)) if f == int(f) else str(f)

def mins_attrs(p):
    mn = p.get('min_qty') or 1
    pr = p.get('print_min')
    unit = p.get('qty_unit') or 'قطعة'
    mode = p.get('print_mode') or ('plain_and_print' if p.get('print_enabled') else 'plain_only')
    if mode == 'print_only' and pr:
        return 'data-mins="print" data-mn="%s" data-pr="" data-u="%s"' % (_n(max(float(mn or 0), float(pr or 0))), esc(unit))
    if mode == 'plain_and_print' and p.get('cat') != 'طباعة':
        return 'data-mins="plain" data-mn="%s" data-pr="%s" data-u="%s"' % (_n(mn), _n(pr) if pr else '', esc(unit))
    if pr:
        return 'data-mins="print" data-mn="%s" data-pr="" data-u="%s"' % (_n(pr), esc(unit))
    return 'data-mins="base" data-mn="%s" data-pr="" data-u="%s"' % (_n(mn), esc(unit))

def mins_line(p):
    """Card minimum line. "سادة" only when the product really offers plain vs printed — never on print products."""
    mn = p.get('min_qty') or 1
    unit = p.get('qty_unit') or 'قطعة'
    pr = p.get('print_min')
    mode = p.get('print_mode') or ('plain_and_print' if p.get('print_enabled') else 'plain_only')
    base = 'أقل كمية %s %s' % (money_loc(mn), unit)
    if mode == 'print_only':
        return ('مطبوع من %s %s' % (money_loc(max(float(mn or 0), float(pr or 0))), unit)) if pr else base
    if mode == 'plain_and_print' and p.get('cat') != 'طباعة':
        s = 'سادة من %s %s' % (money_loc(mn), unit)
        if pr:
            s += ' · مطبوع من ' + money_loc(pr)
        return s
    return ('مطبوع من %s %s' % (money_loc(pr), unit)) if pr else base

def pr_block(price, unit):
    """سعر/وحدة بكارت: النص العربي مرسوم زي ما هو، وdata-pr/data-un بتخلي الترجمة تعيد نسخه باللغة."""
    return ('<b data-price="%s">%s ج.م</b><span data-punit="1|%s">/ %s</span>'
            % (money(price), money(price), esc(unit), unit))
def home_card(p):
    u = img_of((p.get('images') or [None])[0]) or cover_of(p.get('group_id'))
    unit = esc(p.get('qty_unit') or 'قطعة')
    pr = p.get('print_min')
    im = ('<img src="%s"%s alt="%s" width="640" height="360" loading="lazy" decoding="async">' % (esc(opt_img(u)), img_attrs(u), esc(p.get('name') or ''))) if u else ICON
    return ('<a class="p" href="/p/%s"><div class="im">%s</div>\n'
            '   <div class="bd"><div class="nm" data-notr="1" %s>%s</div>\n'
            '    <div class="pr">%s</div>\n'
            '    <div class="mins" data-notr="1" %s>%s</div></div></a>'
            % (esc(str(p.get('id') or '')), im, n_attrs(p), bdi(p.get('name') or ''),
               (pr_block(price_of(p), unit_label(p)) if price_of(p) > 0 else ('<b>السعر عند الطلب</b>')),
               mins_attrs(p), mins_line(p)) )

def sections_html(groups, products):
    # صورة الفئة من categories.image_url (اللي تطبيق الإدارة بيرفعها) — الرجوع لصورة القسم بعدها
    # 2026-12-30: أقسام الرئيسية بقت من الفئات اللي في الداتابيز (مش قايمة ثابتة)،
    # فأي قسم جديد من اللوحة بياخد قسمه في الرئيسية، وأي قسم متمسوح مابيفضلش.
    try:
        _dbc = api('categories?select=name,name_en,image_url,visible,sort&visible=eq.true&order=sort.asc') or []
    except Exception:
        _dbc = []
    _catimg = {str(c.get('name') or ''): c.get('image_url') for c in _dbc if c.get('image_url')}
    _cats = [(str(c.get('name') or '').strip(), 'ال' + str(c.get('name') or '').strip().replace('ال', '', 1))
             for c in _dbc if str(c.get('name') or '').strip()]
    if not _cats:
        _cats = CATS
    by_group = {}
    for p in products:
        if p.get('parent_id'): continue
        by_group.setdefault(p.get('group_id') or '-', []).append(p)
    out = []
    for cat, label in _cats:
        gs = [g for g in groups if (g.get('cat') == cat) and (by_group.get(g.get('id')) or [])]
        if not gs: continue
        cards = []
        for g in gs:
            gid = g.get('id')
            gp = by_group.get(gid) or []
            c = cover_of(gid) or img_of((gp[0].get('images') or [None])[0]) if gp else cover_of(gid)
            pic = ('<img src="%s"%s alt="" width="400" height="225" loading="lazy" decoding="async">' % (esc(opt_img(c)), img_attrs(c))) if c else ('<div class="ph">%s</div>' % ICON)
            cards.append('<a class="cat" href="/c/%s.html">%s\n     <div class="ov"><b data-notr="1" %s>%s</b><span data-cnt="%d">%s</span></div></a>'
                         % (esc(str(gid)), pic, n_attrs(g), esc(g.get('name') or ''),
                            len(gp), ar_count(len(gp), 'product')))
        _ci = _catimg.get(cat) or (gs[0].get('image_url') if gs else None) or cover_of(gs[0].get('id') if gs else None)
        _cim = ('<img src="%s" alt="" width="44" height="44" loading="lazy" decoding="async" style="width:44px;height:44px;border-radius:12px;object-fit:cover;vertical-align:middle;margin-inline-end:8px">' % esc(_ci)) if _ci else ''
        out.append('<section class="sec" id="%s" data-accent="%s"><div class="hd"><h2>%s%s</h2>'
                   '<span>%s</span></div><div class="grid cats">%s</div></section>'
                   % (esc(cat), esc(cat), _cim, esc(label), ar_count(len(gs), 'group'), ''.join(cards)))
    return ''.join(out)

def top_products(products):
    prods = [p for p in products if not p.get('parent_id')]
    with_img = [p for p in prods if (p.get('images') or [])]
    return (with_img or prods)[:8]

def home(groups, products):
    path = SITE + '/index.html'
    t = io.open(path, encoding='utf-8').read()
    top = top_products(products)
    reps = [
        ('<!--seo:sections:start-->', '<!--seo:sections:end-->', sections_html(groups, products)),
        ('<!--seo:top:start-->', '<!--seo:top:end-->', ''.join(home_card(p) for p in top)),
    ]
    for a, b, payload in reps:
        i, j = t.find(a), t.find(b)
        if i < 0 or j < 0 or j < i:
            print('home: marker %s missing, skipped' % a); continue
        t = t[:i + len(a)] + payload + t[j:]
    # ملفات لازم تفضل في جذر الموقع مهما حصل build (تحقق جوجل + مفتاح IndexNow + .nojekyll)
    KEEP_ROOT = ['google8789fbd4d80d2390.html', 'c51ab9cbd4a4e2bd5172c02a49207c0f.txt', '.nojekyll']
    missing = [f for f in KEEP_ROOT if not os.path.exists(SITE + '/' + f)]
    if missing:
        print('WARNING keep-root missing:', ', '.join(missing))
    GVER = '<meta name="google-site-verification" content="eNrQta-QoYV68qA6fi6_qzZ_gyCwQEkSQqf7grGUAsM" />'
    if 'google-site-verification' not in t:
        if '<meta charset="utf-8">' in t:
            t = t.replace('<meta charset="utf-8">', '<meta charset="utf-8">' + GVER, 1)
        elif '</title>' in t:
            t = t.replace('</title>', '</title>' + GVER, 1)
    if '<span id="topCount"></span>' in t:
        t = t.replace('<span id="topCount"></span>', '<span id="topCount">%s</span>' % ar_count(len(top), 'product'), 1)
    ws = {"@context": "https://schema.org", "@type": "WebSite", "name": "ShowMasr — شومصر",
          "alternateName": "شومصر", "url": BASE + "/", "inLanguage": "ar",
          "potentialAction": {"@type": "SearchAction",
                              "target": {"@type": "EntryPoint", "urlTemplate": BASE + "/search.html?q={search_term_string}"},
                              "query-input": "required name=search_term_string"}}
    if 'data-ld="website"' not in t and '</head>' in t:
        t = t.replace('</head>', ld(ws, 'website') + '</head>', 1)
    io.open(path, 'w', encoding='utf-8').write(t)
    print('home prerendered: %d sections, %d top products' % (len(CATS), len(top)))

def card_html(p, gid):
    pid = str(p.get('id') or '')
    img = image_of(p)
    unit = p.get('qty_unit') or 'قطعة'
    price = price_of(p)
    mn = p.get('min_qty') or 1
    name = str(p.get('name') or '')
    sizes = '|'.join(str(s or '').strip() for s in (p.get('opt1') or []) if str(s or '').strip())
    printed = (' · مطبوع من ' + money(p.get('print_min'))) if p.get('print_min') else ''
    im = ('<img src="%s"%s alt="%s" width="640" height="360" loading="lazy" decoding="async">' % (esc(opt_img(img)), img_attrs(img), esc(name))) if img else ''
    return ('<a class="p" data-pid="%s" data-sizes="%s" href="/p/%s"><div class="im">%s</div>'
            '<div class="bd"><div class="nm" data-notr="1" %s>%s</div>'
            '%s'
            '<div class="mins" data-notr="1" %s>%s</div></div></a>'
            % (esc(pid), esc(sizes), esc(pid), im, n_attrs(p), esc(name),
               ('<div class="pr">'+pr_block(price, unit_label(p))+'</div>') if price > 0
               else '<div class="pr"><b>حسب المقاس</b><span>— اطلب عرض سعر</span></div>',
               mins_attrs(p), mins_line(p)))


def size_chips(gid, gp):
    """شرائط المقاسات جوه الـHTML نفسه — نفس ترتيب SM.sizeSort في app.js."""
    raw = []
    for p in gp:
        for s in (p.get('opt1') or []):
            s = str(s or '').strip()
            if s and s not in raw:
                raw.append(s)
    if not raw:
        return ''
    sizes = raw
    if all(re.search(r'\d', s) for s in sizes):
        def key(s):
            return [float(x) for x in re.findall(r'\d+(?:\.\d+)?', str(s))]
        try:
            sizes = sorted(sizes, key=key)
        except Exception:
            sizes = raw
    lbl = 'المقاسات' if any(('×' in s) or re.search(r'\d', s) for s in sizes) else 'الخيارات'
    out = '<span class="szl">%s:</span>' % esc(lbl)
    for s in sizes:
        out += '<a class="sz" data-sz="%s" href="/c/%s.html?size=%s">%s</a>' % (esc(s), esc(gid), esc(quote(s, safe='')), bdi(s))
    return out

AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']


def ar_date(iso):
    """Cairo wall-clock date for a UTC ISO timestamp."""
    try:
        d = datetime.datetime.strptime(str(iso)[:19], '%Y-%m-%dT%H:%M:%S')
    except Exception:
        return ''
    d = d + datetime.timedelta(hours=2)  # Africa/Cairo (EET, no DST in December)
    return '%d %s %d' % (d.day, AR_MONTHS[d.month - 1], d.year)


def sync_release():
    """Mirror settings.release_customer into /release.json and into the static fallback on download.html."""
    try:
        rows = api('settings?key=eq.release_customer&select=value')
        v = (rows[0] or {}).get('value') if rows else None
    except Exception as e:
        print('release: settings read failed (%s) — leaving release.json as is' % str(e)[:60], file=sys.stderr)
        return
    if not isinstance(v, dict) or not v.get('apkUrl'):
        print('release: no apkUrl in settings — skipped')
        return
    info = {}
    try:
        f = str(v['apkUrl']).split('/object/public/')[1]
        req = urllib.request.Request(SB + '/storage/v1/object/info/public/' + f,
                                     headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY})
        info = json.loads(urllib.request.urlopen(req, timeout=30).read().decode())
    except Exception:
        info = {}
    if not info:
        # مش على Supabase storage (مثلاً GitHub releases): نجيب الحجم والتاريخ من الهيدر
        try:
            h = urllib.request.urlopen(urllib.request.Request(str(v['apkUrl']), method='HEAD'), timeout=30)
            cl = h.headers.get('Content-Length')
            if cl: info['size'] = int(cl)
            lm = h.headers.get('Last-Modified')
            if lm:
                try:
                    info['last_modified'] = datetime.datetime.strptime(lm, '%a, %d %b %Y %H:%M:%S %Z').isoformat()
                except Exception:
                    pass
        except Exception:
            pass
    _notes = str(v.get('notes') or '')
    # اللوحة بتكتب \\n نصّي جوه القيمة؛ الموقع بيفصل السطور بسطر حقيقي
    _notes = _notes.replace('\\r\\n', '\n').replace('\\n', '\n')
    _ver = v.get('version')
    _code = v.get('versionCode') or v.get('vc')
    _url = v.get('apkUrl') or v.get('apk')
    _sha = v.get('apkSha256') or v.get('sha256')
    out = {'version': _ver, 'versionName': _ver, 'versionCode': _code, 'vc': _code,
           'apkUrl': _url, 'apk': _url, 'apkSha256': _sha, 'sha256': _sha,
           'notes': _notes, 'size': info.get('size'), 'lastModified': info.get('last_modified')}
    # 2026-12-27 (قرار المالك): apk/release.json هو مصدر الحقيقة — سكربت الإصدار بيكتبه
    # مع الملف اللي اتنشر فعلًا. صف الداتا (settings.release_customer) ممكن يتأخر عنه،
    # فالبناء عمره ما ينزّل النسخة/الكود/البصمة/الملاحظات لقيم أقدم من اللي في الملف ده.
    try:
        _pub = json.load(io.open(SITE + '/apk/release.json', encoding='utf-8'))
    except Exception:
        _pub = None
    if isinstance(_pub, dict) and (_pub.get('apkUrl') or _pub.get('apk')):
        try:
            _pvc = int(_pub.get('versionCode') or _pub.get('vc') or 0)
        except Exception:
            _pvc = 0
        try:
            _ovc = int(out.get('versionCode') or out.get('vc') or 0)
        except Exception:
            _ovc = 0
        if _pvc >= _ovc:
            _pnotes = str(_pub.get('notes') or '').replace('\\r\\n', '\n').replace('\\n', '\n')
            out.update({'version': _pub.get('version'), 'versionName': _pub.get('version') or _pub.get('versionName'),
                        'versionCode': _pvc, 'vc': _pvc,
                        'apkUrl': _pub.get('apkUrl') or _pub.get('apk'), 'apk': _pub.get('apkUrl') or _pub.get('apk'),
                        'apkSha256': _pub.get('apkSha256') or _pub.get('sha256'),
                        'sha256': _pub.get('apkSha256') or _pub.get('sha256')})
            if _pnotes:
                out['notes'] = _pnotes
            if _pub.get('size'):
                out['size'] = _pub['size']
            if _pub.get('lastModified'):
                out['lastModified'] = _pub['lastModified']
    # ثبات lastModified: هيدر الملف اللايف بيتغير مع كل نشر Pages، فبنحافظ على القيمة القديمة
    # طول ما النسخة/الكود/البصمة زي ما هي — عشان البيلد الدوري ما يعملش كوميت فاضي كل لفة
    try:
        prev = json.load(io.open(SITE + '/release.json', encoding='utf-8'))
        if (prev.get('version') == out.get('version') and prev.get('versionCode') == out.get('versionCode')
                and prev.get('apkSha256') == out.get('apkSha256') and prev.get('lastModified')):
            out['lastModified'] = prev['lastModified']
    except Exception:
        pass
    # 2026-12-27: البصمة والنسخة لازم يطابقوا الملف اللي بننشره فعلًا،
    # ونسخة -latest (اللي زرار التحميل بيستخدمها) لازم تبقى نفس بايتات النسخة المرقّمة
    _u = str(out.get('apkUrl') or '')
    if _u.startswith(BASE + '/apk/'):
        def _sha(path):
            import hashlib
            hh = hashlib.sha256()
            with io.open(path, 'rb') as fh:
                for chunk in iter(lambda: fh.read(1 << 20), b''):
                    hh.update(chunk)
            return hh.hexdigest()
        _rel = _u[len(BASE) + 1:]
        _p = os.path.join(SITE, _rel)
        _sha_file = ''
        try:
            _sha_file = _sha(_p)
        except Exception:
            print('WARN-APK-MISSING %s' % _rel)
        if _sha_file and out.get('apkSha256') and _sha_file != str(out['apkSha256']).lower():
            print('WARN-APK-SHA %s file=%s settings=%s' % (_rel, _sha_file, out['apkSha256']))
        if _sha_file:
            _latest = re.sub(r'-[\d][^-/]*\.apk$', '-latest.apk', _rel)
            _lp = os.path.join(SITE, _latest)
            try:
                _lsha = _sha(_lp)
            except Exception:
                _lsha = ''
            if _latest != _rel and _lsha != _sha_file:
                import shutil
                shutil.copyfile(_p, _lp)
                print('SYNCED-LATEST %s' % _latest)
    # ترتيب ثابت للمفاتيح (نفس ترتيب apk/release.json) عشان البيلد ما يعملش diff شكلي كل لفة
    _order = ['version', 'versionName', 'versionCode', 'vc', 'apkUrl', 'apk', 'apkSha256', 'sha256', 'size', 'notes', 'lastModified']
    out = {k: out[k] for k in _order if k in out}
    io.open(SITE + '/release.json', 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
    # download.html بيملكه سكربت الإصدار (نفس اللي بيكتب rel block و apkBtn و ?v= بتاع
    # app.js/styles.css عشان كاش صفحة التحميل يتكسر). البناء مابيكتبش عليه خلاص —
    # بيفحص بس إن الصفحة متزامنة مع النسخة المنشورة، ولو لأ بيطبع تحذير يوصله للـparent.
    size_txt = ('%.1f ميجا' % (float(out['size']) / 1048576)) if out.get('size') else ''
    path = SITE + '/download.html'
    try:
        t = io.open(path, encoding='utf-8').read()
        m_ver = re.search(r'<span id="ver">([^<]*)</span>', t)
        m_sha = re.search(r'<span id="apkSha"[^>]*>([^<]*)</span>', t)
        page_ver = (m_ver.group(1).strip() if m_ver else '')
        page_sha = (m_sha.group(1).strip() if m_sha else '')
        if page_ver != str(out.get('version') or '') or (out.get('apkSha256') and page_sha.lower() != str(out['apkSha256']).lower()):
            print('WARN-DL-STALE page=%s release=%s' % (page_ver or '?', out.get('version')))
    except Exception as e:
        print('WARN-DL-READ %s' % str(e)[:60])
    print('release: %s · %s' % (out.get('version'), size_txt or 'size?'))

CAT_SLUG = {'تغليف': 'packaging', 'طباعة': 'printing', 'دعاية': 'ads'}


def cat_slug(name, name_en=''):
    """نفس قاعدة الموقع (app.js): أسماء معروفة ليها سلاج ثابت، وغيرها من الاسم الإنجليزي
    وإلا هاش ثابت من الاسم العربي — عشان الرابط ما يتغيرش أبدًا."""
    name = str(name or '').strip()
    if name in CAT_SLUG:
        return CAT_SLUG[name]
    base = re.sub(r'[^a-z0-9]+', '-', str(name_en or '').strip().lower()).strip('-')
    if not base:
        # نفس دالة الهاش اللي في app.js بالحرف (djb2) — لازم يطلعوا نفس الـslug
        h = 5381
        for ch in name:
            h = ((h * 33) ^ ord(ch)) & 0xFFFFFFFF
        base = 'cat-' + format(h, 'x')[:8]
    return base[:48]
CAT_META = {
    'تغليف': ('التغليف — بوكسات وشنط وأكياس | شومصر',
              'بوكسات وشنط كرافت وكوشيه وأكياس جرار وعلب هدايا، بمقاسات وأسعار الوحدة وحد أدنى واضح للكمية. من شومصر.'),
    'طباعة': ('الطباعة — كروت واستيكرات وفلايرات | شومصر',
              'كروت شخصية واستيكرات وفلايرات وبروشورات وأكواب ورول أب، بأسعار وحدود كمية مكتوبة. طباعة من شومصر.'),
    'دعاية': ('الدعاية — رول أب وأكواب وهدايا | شومصر',
              'رول أب وأكواب مطبوعة وعلب هدايا ومواد دعاية وإعلان بأسعار واضحة وحدود كمية مكتوبة. من شومصر.'),
}


CAT_FALLBACK = {}


_all_cats = []

def build_cat_pages(groups, products):
    """Static /cat/<slug>.html per category so no page needs a ?c= query URL. Empty categories fall back to their sub-groups, else redirect."""
    tpl = io.open(SITE + '/groups.html', encoding='utf-8').read()
    live_ids = {str(p.get('group_id') or '') for p in products if not p.get('parent_id')}
    made = []
    try:
        dbcats = api('categories?select=id,name,name_en,description,visible,sort&visible=eq.true&order=sort.asc') or []
    except Exception:
        dbcats = []
    catlist = []
    for c in dbcats:
        cn = str(c.get('name') or c.get('id') or '').strip()
        if not cn:
            continue
        catlist.append((cn, cat_slug(cn, c.get('name_en') or '')))
    # 2026-12-30: مفيش أي فئة ثابتة بتتضاف للقايمة. قبل كده كان فيه سطر بيضيف
    # تغليف/طباعة/دعاية لو مش موجودين، فصفحة /cat/ads.html وcats.json والـsitemap
    # كانوا بيفضلوا يعيدوا توليد «دعاية» بعد ما اتمسحت من اللوحة.
    # القاعدة بقت: صفحات الأقسام = الفئات اللي في الداتابيز بـ visible=true وبس.
    _all_cats[:] = list(catlist)
    for cat, slug in catlist:
        url = '%s/cat/%s' % (BASE, slug)  # 2026-12-30: رابط نضيف
        # 2026-12-27: فئة جديدة عندها أقسام لكن لسه من غير منتجات لازم يبقى لها صفحة
        # حقيقية (بأقسامها) مش صفحة «القسم فاضي»
        has_own = any(str(g.get('id') or '') in live_ids for g in groups if g.get('cat') == cat) \
                  or any(str(g.get('cat') or '') == cat for g in groups)
        fb = [gid for gid in CAT_FALLBACK.get(cat, []) if gid in live_ids]
        if not has_own and not fb and cat == 'دعاية':
            t = tpl
            t = re.sub(r'<link rel="canonical" href="[^"]*"', '<link rel="canonical" href="%s"' % url, t, count=1)
            t = re.sub(r'<meta property="og:url" content="[^"]*"', '<meta property="og:url" content="%s"' % url, t, count=1)
            t = re.sub(r'<title>[^<]*</title>', '<title>%s</title>' % esc(CAT_META[cat][0]), t, count=1)
            t = re.sub(r'<meta name="description" content="[^"]*"',
                       '<meta name="description" content="%s"' % esc(CAT_META[cat][1]), t, count=1)
            t = re.sub(r'<meta property="og:title" content="[^"]*"',
                       '<meta property="og:title" content="%s"' % esc(CAT_META[cat][0]), t, count=1)
            t = re.sub(r'<meta property="og:description" content="[^"]*"',
                       '<meta property="og:description" content="%s"' % esc(CAT_META[cat][1]), t, count=1)
            inject = '<script>window.__CAT=%s;window.__CAT_ADS=1;</script>' % json.dumps(cat, ensure_ascii=False)
            t = t.replace('<body>', '<body>' + inject, 1)
            cta = ('<section class="sec"><div class="info" style="display:flex;gap:12px;align-items:center;'
                   'justify-content:space-between;flex-wrap:wrap">\n'
                   '  <div><b style="font-size:16px">محتاج دعاية على مقاسك؟</b><p class="min" style="font-size:12.5px;margin:4px 0 0">'
                   'رول أب، بنر، لوحة إعلانية، ستاند، أو حملة كاملة — ابعت طلب إعلانات وفريق الدعاية يرد عليك على بريدك.</p></div>\n'
                   '  <a class="order" href="/ad-request.html" style="text-decoration:none;text-align:center">طلب إعلانات</a>\n'
                   ' </div></section>\n ')
            t = t.replace(' <div id="ct"></div></main>', cta + '<div id="ct"></div></main>', 1)
            os.makedirs(SITE + '/cat', exist_ok=True)
            io.open(SITE + '/cat/%s.html' % slug, 'w', encoding='utf-8').write(absolutize(t))
            made.append(url)
            continue
        _meta = CAT_META.get(cat)
        if _meta:
            title, desc = _meta
        else:
            _row = [c for c in dbcats if str(c.get('name') or '') == cat]
            _d = str((_row[0].get('description') if _row else '') or '').strip()
            title = '%s | شومصر' % cat
            desc = _d or ('%s من شومصر — منتجات وأسعار وحد أدنى واضح للكمية.' % cat)
        t = tpl
        t = re.sub(r'<link rel="canonical" href="[^"]*"', '<link rel="canonical" href="%s"' % url, t, count=1)
        t = re.sub(r'<meta property="og:url" content="[^"]*"', '<meta property="og:url" content="%s"' % url, t, count=1)
        t = re.sub(r'<title>[^<]*</title>', '<title>%s</title>' % esc(title), t, count=1)
        t = re.sub(r'<meta name="description" content="[^"]*"',
                   '<meta name="description" content="%s"' % esc(desc), t, count=1)
        # صفحة القسم متولّدة من الداتا => تتفهرس: شيل noindex اللي جاي من قالب groups
        t = re.sub(r'<meta name="robots" content="noindex[^"]*">', '', t, count=1)
        t = re.sub(r'<meta property="og:title" content="[^"]*"',
                   '<meta property="og:title" content="%s"' % esc(title), t, count=1)
        t = re.sub(r'<meta property="og:description" content="[^"]*"',
                   '<meta property="og:description" content="%s"' % esc(desc), t, count=1)
        inject = '<script>window.__CAT=%s;' % json.dumps(cat, ensure_ascii=False)
        if not has_own and fb:
            inject += 'window.__CAT_GROUPS=%s;' % json.dumps(fb)
        inject += '</script>'
        t = t.replace('<body>', '<body>' + inject, 1)
        if not has_own and not fb:
            # فئة ظاهرة لسه من غير أقسام/منتجات: صفحة حقيقية بعنوانها + رسالة تجهيز، مش redirect
            banner = ('<section class="sec"><div class="info"><b style="font-size:16px">القسم ده لسه بيتم تجهيزه</b>'
                      '<p class="min" style="font-size:12.5px;margin:4px 0 0">منتجات «%s» هتنزل هنا أول ما تتوفر. '
                      'تقدر تشوف كل الأقسام، أو تكلمنا ونقولك المتاح دلوقتي.</p>'
                      '<a class="order" href="/groups.html" style="text-decoration:none;display:inline-block;margin-top:8px">شوف كل الأقسام</a>'
                      '</div></section>\n ' % esc(cat))
            t = t.replace(' <div id="ct"></div></main>', banner + '<div id="ct"></div></main>', 1)
        if cat == 'دعاية':
            cta = ('<section class="sec"><div class="info" style="display:flex;gap:12px;align-items:center;'
                   'justify-content:space-between;flex-wrap:wrap">\n'
                   '  <div><b style="font-size:16px">محتاج دعاية على مقاسك؟</b><p class="min" style="font-size:12.5px;margin:4px 0 0">'
                   'رول أب، بنر، لوحة إعلانية، ستاند، أو حملة كاملة — ابعت طلب إعلانات وفريق الدعاية يرد عليك على بريدك.</p></div>\n'
                   '  <a class="order" href="/ad-request.html" style="text-decoration:none;text-align:center">طلب إعلانات</a>\n'
                   ' </div></section>\n ')
            t = t.replace(' <div id="ct"></div></main>', cta + '<div id="ct"></div></main>', 1)
        # بيانات منظمة لصفحة القسم: BreadcrumbList + CollectionPage
        cat_ld_bc = {"@context": "https://schema.org", "@type": "BreadcrumbList",
                     "itemListElement": [
                         {"@type": "ListItem", "position": 1, "name": "الرئيسية", "item": BASE + "/"},
                         {"@type": "ListItem", "position": 2, "name": cat, "item": url}]}
        cat_ld_cp = {"@context": "https://schema.org", "@type": "CollectionPage", "name": title,
                     "description": desc, "url": url, "inLanguage": "ar",
                     "isPartOf": {"@type": "WebSite", "name": "ShowMasr — شومصر", "url": BASE + "/"}}
        if '</head>' in t:
            t = t.replace('</head>', ld(cat_ld_bc, 'static') + ld(cat_ld_cp, 'static') + '</head>', 1)
        os.makedirs(SITE + '/cat', exist_ok=True)
        io.open(SITE + '/cat/%s.html' % slug, 'w', encoding='utf-8').write(absolutize(t))
        made.append(url)
    # امسح صفحات الأقسام اللي فئتها اتشالت من الداتا (مفيش صف => مفيش صفحة)
    _live = {m.rsplit('/', 1)[-1][:-5] for m in made}
    try:
        for _fn in sorted(os.listdir(SITE + '/cat')):
            if _fn.endswith('.html') and _fn[:-5] not in _live:
                os.remove(SITE + '/cat/' + _fn)
                print('RM-STALE-CAT %s' % _fn)
    except Exception:
        pass
    # صفحات الأقسام الحقيقية لازم تتفهرس — بنشيل noindex اللي جاي من القالب
    for _slug in CAT_SLUG.values():
        _f = SITE + '/cat/%s.html' % _slug
        try:
            _t = io.open(_f, encoding='utf-8').read()
        except Exception:
            continue
        if '<title>القسم ده لسه فاضي' in _t:
            continue
        _n = re.sub(r'<meta name="robots" content="noindex[^"]*">', '', _t, count=1)
        if _n != _t:
            io.open(_f, 'w', encoding='utf-8').write(_n)
    return made


def _d(v):
    """تاريخ ISO (YYYY-MM-DD) من قيمة جاية من الداتابيز، أو None."""
    t = str(v or '').strip()
    return t[:10] if len(t) >= 10 and t[4] == '-' and t[7] == '-' else None


def _maxd(*vals):
    """أحدث تاريخ بين القيم المتاحة (مقارنة نصية بتشتغل على ISO)."""
    xs = [v for v in vals if v]
    return max(xs) if xs else datetime.date.today().isoformat()


def feed_ok(p):
    """نفس شرط دخول المنتج في فيد Merchant: سعر موجب + صورة. الـsitemap بيستخدم نفس الشرط."""
    try:
        price = price_of(p)
    except Exception:
        price = 0
    if not price or price <= 0:
        return False
    return bool((p.get('images_clean') or p.get('images') or [None])[0])

def sync_sitemap(products, groups, cats):
    """Rebuild sitemap.xml from live data only: no dead links, absolute URLs, real lastmod."""
    path = SITE + '/sitemap.xml'
    today = datetime.date.today().isoformat()
    keep, old_mod = [], {}
    # الصفحات الثابتة + المدونة: قائمة صريحة، وكل رابط لازم ملفه يكون موجود
    # 2026-12-27: groups.html وsearch.html عليهم/هياخدوا noindex → مينفعش يكونوا في الـsitemap
    # 2026-12-30: روابط نضيفة بدون .html (الـ.html بيعمل 308)
    static = ['', 'contact', 'support', 'download', 'privacy', 'terms']
    for rel in static:
        if os.path.exists(os.path.join(SITE, rel + '.html')) if rel else True:
            u = BASE + ('/' + rel if rel else '/')
            keep.append(u); old_mod[u] = today
    if os.path.isdir(os.path.join(SITE, 'blog')):
        keep.append(BASE + '/blog/'); old_mod[BASE + '/blog/'] = today
        # 2026-12-30: روابط المدونة بقت من posts.json (الداتا) بدل glob على blog/*.html.
        # السبب: البناء كان بيتشغّل في شجرة من غير ملفات المقالات فالـsitemap طلع صفر مقال،
        # وكمان اللينك الصح بقى /blog/<slug> النضيف (الـ.html بيعمل 308 ليه).
        _posts = []
        try:
            _posts = json.load(io.open(os.path.join(SITE, 'blog', 'posts.json'), encoding='utf-8'))
        except Exception:
            _posts = []
        if isinstance(_posts, list) and _posts:
            for q in _posts:
                slug = str((q or {}).get('slug') or '').strip()
                if not slug:
                    continue
                u = BASE + '/blog/' + slug
                _d = str(q.get('date') or '')[:10]
                keep.append(u)
                old_mod[u] = _d if re.match(r'^\d{4}-\d{2}-\d{2}$', _d) else today
        else:
            for f in sorted(glob.glob(os.path.join(SITE, 'blog', '*.html'))):
                # 2026-12-27: template.html (noindex) وindex.html (نسخة مكررة من /blog/) مش صفحات مفهرسة
                if os.path.basename(f) in ('template.html', 'index.html'):
                    continue
                u = BASE + '/blog/' + os.path.basename(f)
                keep.append(u)
                old_mod[u] = datetime.date.fromtimestamp(os.path.getmtime(f)).isoformat()
    def d(v):
        v = str(v or '')
        return v[:10] if re.match(r'^\d{4}-\d{2}-\d{2}', v) else today
    entries = [(u, old_mod.get(u, today), 'weekly', '0.9' if u.rstrip('/') == BASE else '0.5') for u in keep]
    live_ids = {str(p.get('group_id') or '') for p in products if not p.get('parent_id')}
    for g in groups:
        gid = str(g.get('id') or '').strip()
        if not gid or gid not in live_ids:
            continue
        if not os.path.exists(SITE + '/c/' + gid + '.html'):
            continue
        entries.append(('%s/c/%s.html' % (BASE, gid), max(d(g.get('updated_at')), d(g.get('created_at'))), 'weekly', '0.7'))
    for u in cats:
        _rel = u[len(BASE):] if u.startswith(BASE) else u
        # 2026-12-30: نaccept الشكلين (بالـ.html أو بالنضيف) — الرابط في الـsitemap دايمًا نضيف
        if os.path.exists(SITE + _rel) or os.path.exists(SITE + _rel + '.html'):
            entries.append((u, today, 'weekly', '0.8'))
    for p in products:
        pid = str(p.get('id') or '').strip()
        if not pid or not os.path.exists(SITE + '/p/' + pid + '.html'):
            continue
        # 2026-12-31: شرط الفيد (سعر + صورة) ملك Google Merchant بس — الـsitemap بيفهرس كل صفحة موجودة،
        # وإلا منتجات «مقاس مخصوص» (من غير سعر) كانت بتتشال من الـsitemap وهي صفحاتها شغالة.
        if not (p.get('images') or []):
            continue
        entries.append(('%s/p/%s.html' % (BASE, pid), max(d(p.get('updated_at')), d(p.get('created_at'))), 'weekly', '0.8'))
    # 2026-12-30: روابط المنتجات/الأقسام/الفئات في الـsitemap نضيفة بدون .html
    # (زي اللي الموقع بيبعته فعلًا — الـ.html بيعمل 308)
    _clean = re.compile(r'^(' + re.escape(BASE) + r'/(?:p|c|cat)/[^/]+)\.html$')
    entries = [(_clean.sub(r'\1', u), m, cf, pr) for u, m, cf, pr in entries]
    seen, uniq = set(), []
    for e in entries:
        if e[0] in seen:
            continue
        seen.add(e[0]); uniq.append(e)
    uniq.sort(key=lambda e: (0 if e[0].rstrip('/') == BASE else 1, e[0]))
    body = ''.join('\n  <url>\n    <loc>%s</loc>\n    <lastmod>%s</lastmod>\n    <changefreq>%s</changefreq>\n    <priority>%s</priority>\n  </url>'
                   % (html.escape(u), m, cf, pr) for u, m, cf, pr in uniq)
    out = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + body + '\n</urlset>\n')
    io.open(path, 'w', encoding='utf-8').write(out)
    return len(uniq)


def prune(active_products, active_groups, all_product_ids=None):
    """Products/groups that went inactive or were deleted: turn their page into a redirect to the group (no 404s)."""
    keep_p = {str(p.get('id') or '').strip() for p in active_products}
    # منتجات موجودة في الداتا بس متوقفة (مش ظاهرة للمفتاح العام): صفحاتها تفضل «المنتج مش متاح» ومتتمسحش
    KEEP_STUBS = set()
    exists_p = {str(x) for x in (all_product_ids or [])} | keep_p | KEEP_STUBS
    keep_c = {str(g.get('id') or '').strip() for g in active_groups}
    live_ids = {str(p.get('group_id') or '') for p in active_products if not p.get('parent_id')}
    gone = []
    for f in glob.glob(SITE + '/p/*.html'):
        pid = os.path.basename(f)[:-5]
        if pid in keep_p:
            continue
        try:
            t = io.open(f, encoding='utf-8').read()
        except Exception:
            continue
        m = re.search(r'href="/c/([A-Za-z0-9_-]+)\.html"', t)
        tgt = m.group(1) if m else ''
        # القسم اللي الصفحة بتشاور عليه لازم يكون لسه موجود وفيه منتجات، وإلا نروح لصفحة كل الأقسام
        target = ('/c/' + tgt + '.html') if (tgt and tgt in keep_c and tgt in live_ids) else '/groups.html'
        stub = ('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
                '<meta name="viewport" content="width=device-width,initial-scale=1">'
                '<title>المنتج مش متاح — شومصر</title>'
                '<link rel="canonical" href="%s%s">'
                '<meta name="robots" content="noindex,follow">'
                '</head>'
                '<body style="font-family:system-ui,sans-serif;padding:28px;text-align:center">'
                '<h1 style="font-size:20px;margin:0 0 10px">المنتج مش متاح دلوقتي</h1>'
                '<p style="color:#6b5a4e;margin:0 0 14px">المنتج ده مش معروض حالياً. تقدر تشوف باقي المنتجات من هنا.</p>'
                '<p><a href="%s" style="color:#F06A24;font-weight:800">شوف باقي المنتجات</a> · '
                '<a href="/groups.html" style="color:#F06A24;font-weight:800">كل الأقسام</a></p>'
                '</body></html>' % (BASE, target, target))
        if exists_p and pid not in exists_p:
            # المنتج نفسه متمسوح من الداتا: الصفحة تتمسح وترجع 404 بدل صفحة 200 فاضية
            try:
                os.remove(f)
            except OSError:
                pass
            gone.append('p/' + pid + ' -> 404')
            continue
        io.open(f, 'w', encoding='utf-8').write(stub)
        gone.append('p/' + pid + ' -> ' + target)
    for f in glob.glob(SITE + '/c/*.html'):
        gid = os.path.basename(f)[:-5]
        if gid in keep_c and gid in live_ids:
            continue
        if gid in keep_c:
            # قسم لسه مفعّل بس مفيهوش منتجات: صفحته بتحوّل لصفحة القسم الرئيسي بدل ما تفضل فاضية
            cat = ''
            try:
                cat = str((api('product_groups?select=cat&id=eq.' + gid) or [{}])[0].get('cat') or '')
            except Exception:
                cat = ''
            slug = CAT_SLUG.get(cat)
            target = ('/cat/%s.html' % slug) if slug else '/groups.html'
            tf = SITE + target if target != '/groups.html' else ''
            if tf and os.path.exists(tf) and 'noindex,follow' in io.open(tf, encoding='utf-8').read():
                target = '/groups.html'   # القسم الرئيسي نفسه فاضي، فمنلفّش على صفحة بتحوّل
            stub = ('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
                    '<meta name="viewport" content="width=device-width,initial-scale=1">'
                    '<title>القسم ده لسه فاضي — شومصر</title>'
                    '<link rel="canonical" href="%s%s">'
                    '<meta name="robots" content="noindex,follow">'
                    '<meta http-equiv="refresh" content="0; url=%s">'
                    '<script>location.replace(%s);</script></head>'
                    '<body style="font-family:system-ui,sans-serif;padding:28px;text-align:center">'
                    '<p>القسم ده لسه فاضي. <a href="%s" style="color:#F06A24;font-weight:800">شوف الأقسام المتاحة</a>.</p>'
                    '</body></html>' % (BASE, target, target, json.dumps(target), target))
            try:
                os.remove(f)
            except OSError:
                pass
            gone.append('c/' + gid + ' -> 404')
            continue
        os.remove(f)
        gone.append('c/' + gid + ' (removed)')
    return gone


def _opt_list(p):
    v = p.get('opt1')
    if isinstance(v, list):
        out = [str(x).strip() for x in v if str(x).strip()]
    elif isinstance(v, str) and v.strip():
        try:
            j = json.loads(v)
            out = [str(x).strip() for x in j] if isinstance(j, list) else [v.strip()]
        except Exception:
            out = [x.strip() for x in v.split(',') if x.strip()]
    else:
        out = []
    return out


def static_product_block(p, name, price, unit, mn, gname_s, gid):
    """محتوى المنتج كنص حقيقي في الـHTML وقت البناء — عشان الزاحف يشوفه من غير JS.
    الـJS بعد كده بي hydrate فوقه، فالتجربة للمستخدم ما بتتغيرش."""
    desc = str(p.get('description') or '').strip()
    paras = [x.strip() for x in desc.split('\n') if x.strip()]
    sizes = _opt_list(p)
    size_lab = str(p.get('opt1_lab') or '').strip() or 'المقاس'
    unit_lab = unit_label(p)
    # 2026-12-27: أقل كمية و«بتزيد بـ» لازم يستخدموا اسم الوحدة الأساسي (استيكر/بوكس)،
    # مش unit_lab اللي بيحمل عدد الوحدة (100 استيكر) — كان بيطلع «أقل كمية 100 100 استيكر»
    unit_base = esc(p.get('qty_unit') or 'قطعة')
    per = per_of(p)
    price_html = pr_block(price, unit_lab) if price > 0 \
                 else '<b>سعر خاص بالمقاس</b><span>— اطلب عرض سعر</span>'
    rows = []
    rows.append(('القسم', gname_s))
    if sizes:
        rows.append((size_lab, '، '.join(sizes[:12]) + ('…' if len(sizes) > 12 else '')))
    if p.get('material_label'):
        rows.append(('الخامة', str(p.get('material_label'))))
    rows.append(('الوحدة', unit_lab))
    rows.append(('أقل كمية', '%s %s' % (money(mn), unit_base)))
    if Number_step := p.get('step'):
        try:
            st = float(Number_step)
        except Exception:
            st = 0
        if st > 1:
            rows.append(('الكمية بتزيد بـ', '%s %s' % (money(st), unit_base)))
    if p.get('print_enabled') is not False:
        pr = p.get('print_min')
        face = p.get('print_faces_max')
        line = 'متاحة'
        try:
            if pr and float(pr) > 0:
                line += ' — أقل كمية للطباعة %s %s' % (money(float(pr)), unit_base)
        except Exception:
            pass
        try:
            if face and float(face) > 1:
                line += ' — لحد %d وجه' % int(float(face))
        except Exception:
            pass
        if p.get('print_note'):
            line += ' — ' + str(p.get('print_note'))
        rows.append(('الطباعة', line))
    if per > 1:
        rows.append(('طريقة البيع', '%s %s في المرة' % (money(per), unit_lab)))
    spec = ''.join('<div class="acct-kv"><span>%s</span><b>%s</b></div>' % (esc(k), esc(v)) for k, v in rows)
    body = ''.join('<p style="margin-top:10px">%s</p>' % esc(t) for t in paras) or \
           '<p style="margin-top:10px">%s متوفر من شومصر بمقاسات وأسعار وحد أدنى واضح للكمية.</p>' % esc(name)
    steps = ('<h2 style="font-size:17px;margin:22px 0 8px">إزاي تطلب</h2>'
             '<ol style="margin:0;padding-inline-start:20px;line-height:2;font-size:13.5px">'
             '<li>اختار %s والكمية من الصفحة دي، والكمية بتزيد بـ%s %s.</li>'
             + ('<li>حدّد حالة الطباعة: سادة من غير طباعة، أو مطبوع بلوجو/تصميم.</li>' if p.get('print_enabled') is not False else '') +
             '<li>راجع الطلب في السلة، واكتب اسمك ورقم واتساب والعنوان.</li>'
             '<li>بعد إرسال الطلب، تُراجع التفاصيل مع فريق المبيعات على واتساب: الطباعة أو التصميم، والشحن.</li>'
             '</ol>') % (esc(size_lab), esc(money(p.get('step') or 1)), unit_base)
    print_block = '' if p.get('print_enabled') is False else ('<h2 style="font-size:17px;margin:22px 0 8px">الطباعة والتصميم</h2>'
                   '<p style="margin:0;line-height:2;font-size:13.5px">الطباعة على %s بتتم بعد تأكيد التصميم. '
                   'بنقبل ملفات PDF أو AI أو PSD أو CDR أو صورة بجودة عالية، ولو معندكش ملف جاهز فريق شومصر يقدر يعمل التصميم '
                   'أو تصميم اللوجو بتكلفة منفصلة تتحدد حسب الشغل. اللوجو بيتحفظ عندنا باسمك، فمش هتحتاج تبعته كل مرة.</p>'
                   % esc(name))
    ship_block = ('<h2 style="font-size:17px;margin:22px 0 8px">التوصيل والدفع</h2>'
                  '<p style="margin:0;line-height:2;font-size:13.5px">الشحن داخل مصر، وتكلفته بتتحسب حسب الحجم والوزن والكمية '
                  'وقت تجهيز الطلب. عربون ٥٠٪ من قيمة الطلب بيتدفع لتأكيد التنفيذ، والباقي حسب طريقة الاستلام. '
                  'الدفع عن طريق المبيعات وأرقامنا الرسمية فقط: إنستاباي، فودافون كاش، أو كاش في المكتب. '
                  'الموقع مابيسجّلش دفع أونلاين ومابيطلبش بيانات كارت.</p>')
    _h1name = esc(name).replace(' × ', '\u00a0×\u00a0')
    head_block = ('<div class="info"><h1><bdi>' + _h1name + '</bdi></h1><div class="price">' + price_html + '</div>'
                  '<div class="min">أقل كمية ' + money(mn) + ' ' + unit_base + '</div>'
                  + body + '</div>')
    spec_block = ('<div class="info" style="margin-top:12px"><h2 style="font-size:17px;margin:0 0 10px">المواصفات</h2>'
                  + spec + '</div>')
    lead_block = ('<h2 style="font-size:17px;margin:22px 0 8px">مدة التنفيذ والاستلام</h2>'
                  '<p style="margin:0;line-height:2;font-size:13.5px">مدة التنفيذ بتتحدد حسب الكمية وحسب نوع الطباعة، '
                  'وبتتأكد معاك على واتساب قبل ما نبدأ. الطلبات السادة اللي موجودة في المخزن بتخرج على طول، '
                  'والطلبات المطبوعة بتدخل خط التنفيذ بعد اعتماد التصميم. تقدر تستلم من المكتب في شبرا الخيمة، '
                  'أو نشحن لعنوانك في أي محافظة، والاستلام من المكتب بيوفر مصاريف الشحن.</p>')
    tail_block = '<div class="info" style="margin-top:12px">' + steps + print_block + lead_block + ship_block + '</div>'
    return head_block + spec_block + tail_block



def write_cats_json():
    """cats.json = الفئات اللي ليها صفحة فعلًا. الـnav في app.js بيقراه فمايحطش لينك ميت."""
    rows = [{'name': n, 'slug': s, 'url': '/cat/%s.html' % s} for n, s in _all_cats]
    io.open(SITE + '/cats.json', 'w', encoding='utf-8').write(
        json.dumps({'built': datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ'), 'cats': rows},
                   ensure_ascii=False, indent=1) + '\n')
    print('cats.json: %d categories' % len(rows))


def link_check(groups, products):
    """فحص بعد البناء: كل لينك في التنقل لازم يبقى له ملف. أي 404 = البناء يفشل."""
    missing = []
    for n, s in _all_cats:
        f = SITE + '/cat/%s.html' % s
        if not os.path.exists(f):
            missing.append('/cat/%s.html' % s)
    for g in groups:
        gid = str(g.get('id') or '').strip()
        if not gid: continue
        if not os.path.exists(SITE + '/c/%s.html' % gid):
            missing.append('/c/%s.html' % gid)
    # 2026-12-28: صفحات /p/ بقت بتترندر من الـWorker وقت الطلب، والبناء مبقاش يكتبها.
    # فحص «الملف موجود في الشجرة» بقى غلط: أي منتج جديد هيفشّل البناء وهو سليم.
    # الفحص الجديد بيسأل الموقع الحقيقي: الملف الثابت لو موجود = تمام، ولو مش موجود
    # بنتأكد إن اللينك بيرد 200 من الـWorker. 404 حقيقي = البناء يفشل زي الأول.
    # (لما الـWorker يوفّر /__check/p/<id> نستبدل الطلب العادي بيه — أسرع وأدق.)
    live_checked = 0
    for p in products:
        pid = str(p.get('id') or '').strip()
        if not pid: continue
        if os.path.exists(SITE + '/p/%s.html' % pid):
            continue
        # 2026-12-28: الـWorker بقى عنده endpoint فحص مخصوص بدل تحميل الصفحة كلها:
        # 200 {"served":true} = تمام · 404 = لينك مكسور (يفشل البناء) · 503 = مشكلة عندنا (تحذير بس)
        url = BASE + '/__check/p/%s' % pid
        try:
            req = urllib.request.Request(url, method='GET', headers={'User-Agent': 'ShowMasr-BuildCheck/1.0'})
            with urllib.request.urlopen(req, timeout=15) as r:
                code = getattr(r, 'status', 200)
            if code != 200:
                missing.append('/p/%s (HTTP %s)' % (pid, code))
            else:
                live_checked += 1
        except urllib.error.HTTPError as e:
            if e.code == 404:
                missing.append('/p/%s (404 من الموقع — مش متاح)' % pid)
            else:
                print('WARN-LINK-CHECK: /__check/p/%s رجّع HTTP %s — مش بنفشّل البناء على خطأ مؤقت' % (pid, e.code))
        except Exception as e:
            print('WARN-LINK-CHECK: تعذّر الوصول لـ/p/%s.html (%s) — مش بنفشّل البناء على مشكلة شبكة' % (pid, str(e)[:60]))
    if missing:
        print('LINK-CHECK FAIL: %d links without a page: %s' % (len(missing), ', '.join(missing[:12])))
        sys.exit(1)
    print('link-check: ok (%d cat + %d groups + %d products · %d اتحققوا لايف من الـWorker)' % (len(_all_cats), len(groups), len(products), live_checked))

def verify_inline_js():
    """حارس قبل النشر: لو أي صفحة فيها سكربت داخلي مش بيتقرأ، البناء يتوقف.
    2026-12-28 11:23 م: بناء وصل موبايل عميل فيه SyntaxError في السلة والأقسام والشروط."""
    import subprocess
    checker = os.path.join(SITE, 'tools', 'check-inline-js.py')
    if not os.path.exists(checker):
        print('WARN-INLINE-JS: الفاحص مش موجود — الفحص اتخطى')
        return
    r = subprocess.run([sys.executable, checker, '--all'])
    if r.returncode == 0:
        return
    if r.returncode == 2:
        print('WARN-INLINE-JS: node مش موجود على الجهاز — الفحص اتخطى (مش مضمون)')
        return
    print('BUILD-FAIL: فيه سكربت مكسور — البناء اتوقف قبل النشر. صلّح الغلطة فوق وبعدين ابني تاني.')
    raise SystemExit(3)


def build():
    global REVIEWS
    # 2026-12-27: قسم «آراء عملائنا» (تقييمات فيسبوك) بيتحدّث من reviews/fb-reviews.json
    # قبل قراءة product.html، عشان صفحات /p/ تتولّد وفيه القسم الجديد
    try:
        sys.path.insert(0, os.path.join(SITE, 'tools'))
        import fb_reviews
        fb_reviews.refresh()
    except Exception as e:
        print('fb_reviews failed: ' + str(e), file=sys.stderr)
    # 2026-12-28: قالب صفحة المنتج بقى ملف واحد في seo/templates/product.html —
    # البناء وصفحة /product.html الاتنين بيتولّدوا منه، فمفيش نسختين يقدروا يختلفوا.
    prod_tpl_raw = io.open(SITE + '/seo/templates/product.html', encoding='utf-8').read()
    prod_tpl = fill_tpl(prod_tpl_raw)
    # الصفحة العامة /product.html بتتكتب من نفس القالب — مفيش نسخة تانية تتعدّل لوحدها
    if io.open(SITE + '/product.html', encoding='utf-8').read() != prod_tpl:
        write(SITE + '/product.html', prod_tpl)
        print('product.html: اتكتب من القالب (كان مختلف عنه)')
    # الصفحة العامة نفسها بتتكتب من القالب في آخر البناء (شوف build())
    cat_tpl = io.open(SITE + '/category.html', encoding='utf-8').read()
    products = api('products?select=*,product_materials(name,prices,active)&active=eq.true&order=sort.asc,created_at.desc')
    # 2026-12-30: بناء من غير داتا بيكتب موقع فاضي (صفحات أقسام فاضية + sitemap ناقص).
    # لو مفيش منتجات، البناء يقف بدل ما ينشر نسخة ناقصة.
    if not products:
        raise SystemExit('BUILD ABORTED: مفيش منتجات من الداتابيز — مبنكتبش موقع فاضي')
    # نفس تصحيح الأوصاف اللي في tools/build_catalog.py — مطابقة بالحرف الكامل بس،
    # لحد ما صف المنتج نفسه يتعدّل في الداتابيز.
    _DFIX = {
        '• التسعير بيتحدد من فريق شومصر حسب المقاس والكمية، والإجمالي بيظهر مبدئي لحد ما نأكده.':
        '• يُحدَّد السعر حسب المقاس والكمية، ويُبلَّغ به العميل قبل التنفيذ.',
    }
    for _p in (products or []):
        _d = _p.get('description')
        if isinstance(_d, str) and _d:
            for _a, _b in _DFIX.items():
                if _a in _d:
                    _p['description'] = _d.replace(_a, _b)
    groups = api('product_groups?select=*&active=eq.true&order=sort.asc')
    GROUP_IMG.update({str(g.get('id') or ''): (g.get('image_url') or '') for g in groups})
    gname = {g['id']: (g.get('name') or '') for g in groups}

    # 2026-12-28: مفتاح توليد صفحات /p/ — اتقفل لأن الـWorker بقى هو اللي بيرندرها
    n_p = n_c = 0
    for p in products:
        pid = str(p.get('id') or '').strip()
        if not pid: continue
        name = str(p.get('name') or '').strip() or pid
        url = '%s/p/%s.html' % (BASE, pid)
        desc = str(p.get('description') or '').strip().split('\n')[0] or \
               (name + ' — متوفر من شومصر بمقاسات وأسعار وحد أدنى واضح للكمية.')
        title = name + ' | شومصر'
        img = image_of(p)
        price = price_of(p)
        unit = p.get('qty_unit') or 'قطعة'
        mn = p.get('min_qty') or 1
        gid = p.get('group_id')
        gname_s = gname.get(gid) or p.get('cat') or 'القسم'

        t = set_head(prod_tpl, HEAD_REPL, title, desc[:158], url, img)
        t = t.replace('<meta charset="utf-8">',
                      '<meta charset="utf-8"><script>window.__PID=%s;</script>' % json.dumps(pid), 1)
        prod_ld = {"@context": "https://schema.org", "@type": "Product", "name": name, "sku": pid,
                   "url": url, "brand": {"@type": "Brand", "name": "شومصر"}, "description": desc}
        if img: prod_ld['image'] = [img]
        if price > 0:
            offer = {"@type": "Offer", "price": money(price), "priceCurrency": "EGP",
                     "url": url, "availability": "https://schema.org/InStock",
                     "itemCondition": "https://schema.org/NewCondition",
                     "seller": {"@type": "Organization", "name": "شومصر"}}
            per = per_of(p)
            if per > 1:
                offer["priceSpecification"] = {"@type": "UnitPriceSpecification", "price": money(price / per),
                                               "priceCurrency": "EGP",
                                               "referenceQuantity": {"@type": "QuantitativeValue",
                                                                     "value": int(per) if per == int(per) else per,
                                                                     "unitText": p.get('qty_unit') or 'قطعة'}}
            offer["shippingDetails"] = [{
                "@type": "OfferShippingDetails",
                "shippingDestination": {"@type": "DefinedRegion", "addressCountry": "EG"},
                "deliveryTime": {"@type": "ShippingDeliveryTime",
                                 "handlingTime": {"@type": "QuantitativeValue", "minValue": 2, "maxValue": 5, "unitCode": "DAY"},
                                 "transitTime": {"@type": "QuantitativeValue", "minValue": 1, "maxValue": 5, "unitCode": "DAY"}},
                "description": "الشحن داخل مصر. تكلفة الشحن بتتحسب حسب الحجم والوزن والكمية، وبتتحدد وقت تجهيز الطلب."}]
            offer["hasMerchantReturnPolicy"] = {
                "@type": "MerchantReturnPolicy", "applicableCountry": "EG",
                "returnPolicyCategory": "https://schema.org/MerchantReturnNotPermitted",
                "description": "سياسة الاستبدال والعيوب: لا يوجد استرجاع أو استبدال بعد بدء التنفيذ، والاستثناء الوحيد عيب تصنيع من جانبنا أو اختلاف واضح عن المقاس أو المواصفات المعتمدة؛ ويُقدَّم أي بلاغ من خلال القنوات الرسمية، وإذا كانت المواصفات المنفَّذة مخالفة لما اعتمده العميل في الفاتورة تصحّح الشركة العمل أو تعيد تنفيذه على نفقتها."}
            prod_ld['offers'] = offer
        items = [{"@type": "ListItem", "position": 1, "name": "الرئيسية", "item": BASE + "/"}]
        if gid:
            items.append({"@type": "ListItem", "position": 2, "name": gname_s,
                          "item": '%s/c/%s.html' % (BASE, gid)})
        items.append({"@type": "ListItem", "position": len(items) + 1, "name": name, "item": url})
        bc = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": items}
        _rv = REVIEWS.get(pid) or []
        if _rv:
            _n = len(_rv); _avg = round(sum(x['rating'] for x in _rv) / _n, 1)
            prod_ld['aggregateRating'] = {"@type": "AggregateRating", "ratingValue": _avg,
                                          "reviewCount": _n, "bestRating": 5, "worstRating": 1}
            prod_ld['review'] = [{"@type": "Review",
                                  "author": {"@type": "Person", "name": (x['name'] or 'عميل شومصر')},
                                  "reviewRating": {"@type": "Rating", "ratingValue": x['rating'], "bestRating": 5},
                                  "reviewBody": x['body'],
                                  "datePublished": x['at']} for x in _rv[:5] if x['rating'] > 0]
        static_ld = ld(prod_ld, 'static') + ld(bc, 'static')
        if '</head>' in t:
            t = t.replace('</head>', static_ld + '</head>', 1)
        price_html = pr_block(price, unit_label(p)) if price > 0 \
                     else '<b>سعر خاص بالمقاس</b><span>— اطلب عرض سعر</span>'
        block = static_product_block(p, name, price, unit, mn, gname_s, gid)
        crumb = ('<a href="/">الرئيسية</a> / <a href="/c/%s.html">%s</a> / <b data-notr="1" style="color:var(--ink)">%s</b>'
                 % (esc(str(gid or '')), esc(gname_s), esc(name)))
        t = t.replace('<div class="crumb" id="crumb"></div>', '<div class="crumb" id="crumb">%s</div>' % crumb, 1)
        t = t.replace('<div class="pd" id="pd"><div class="empty">جارٍ التحميل…</div></div>', '<div class="pd" id="pd">%s</div>' % block, 1)
        # 2026-12-27: بلوك التقييمات من sm_reviews_public — بيتولّد مع كل بناء، ولو مفيش تقييمات بنسيب الحالة الفاضية زي ما هي
        rv = REVIEWS.get(pid) or []
        if rv:
            rb = reviews_html(rv)
            _i = t.find('<div class="revs" id="revs">')
            _j = t.find('<div id="simWrap"', _i)
            if _i > 0 and _j > _i:
                t = t[:_i] + rb + t[_j:]
        # 2026-12-28: صفحات /p/ بقت بتترندر من Cloudflare Worker وقت الطلب من نفس القالب
        # (seo/templates/product.html). البناء مبقاش يكتبها — الملفات الثابتة في p/ متجمّدة
        # كاحتياطي طارئ وممنوع نعيد توليدها أو نمسحها. أي تغيير في صفحة المنتج = تعديل القالب ونشره.
        if WRITE_P_PAGES:
            write(SITE + '/p/%s.html' % pid, absolutize(t))
        n_p += 1

    for g in groups:
        gid = str(g.get('id') or '').strip()
        if not gid: continue
        name = str(g.get('name') or '').strip() or gid
        url = '%s/c/%s.html' % (BASE, gid)
        cat = str(g.get('cat') or '').strip()
        desc = (name + ' — مقاسات وأسعار وحد أدنى واضح للكمية من شومصر' + ((' — ' + cat) if cat else '') + '.')
        title = name + ' — مقاسات وأسعار | شومصر'
        cover = cover_of(gid)
        t = set_head(cat_tpl, CAT_HEAD_REPL, title, desc[:158], url, cover)
        t = t.replace('<meta charset="utf-8">',
                      '<meta charset="utf-8"><script>window.__GID=%s;</script>' % json.dumps(gid), 1)
        items = [{"@type": "ListItem", "position": 1, "name": "الرئيسية", "item": BASE + "/"},
                 {"@type": "ListItem", "position": 2, "name": name, "item": url}]
        bc = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": items}
        t = t.replace('<script src="app.js?v=20261226d', ld(bc, 'static') + '<script src="app.js?v=20261226d', 1)
        crumb = ('<a href="/">الرئيسية</a> / <a href="/#%s">%s</a> / <b style="color:var(--ink)">%s</b>'
                 % (esc(cat), esc(cat), esc(name)))
        t = t.replace('<div class="crumb" id="crumb"></div>', '<div class="crumb" id="crumb">%s</div>' % crumb, 1)
        t = t.replace('<h1 id="ttl">القسم</h1>', '<h1 id="ttl" data-notr="1" %s>%s</h1>' % (n_attrs(g), esc(name)), 1)
        if cover:
            gcount = len([x for x in products if x.get('group_id') == gid])
            banner = ('<img src="%s"%s alt="%s" width="1200" height="675"><div class="ov"><strong class="bh1" data-notr="1" %s>%s</strong>'
                      '<p><span data-cnt="%d">%s</span> · <span data-t="الأسعار بالوحدة وحدود الكمية مكتوبة على كل منتج">الأسعار بالوحدة وحدود الكمية مكتوبة على كل منتج</span></p></div>'
                      % (esc(opt_img(cover, 900)), img_attrs(cover), esc(name), n_attrs(g), esc(name), gcount, ar_count(gcount, 'product')))
            t = t.replace('<div class="banner" id="banner" style="display:none"></div>',
                          '<div class="banner" id="banner">%s</div>' % banner, 1)
        gp = [x for x in products if x.get('group_id') == gid]
        gp.sort(key=lambda x: str(x.get('created_at') or ''), reverse=True)  # نفس ترتيب الـAPI: created_at desc
        gp.sort(key=lambda x: (x.get('sort') if isinstance(x.get('sort'), (int, float)) else 0))  # وبعدين sort تصاعدي
        if gp:
            cards = ''.join(card_html(x, gid) for x in gp)
            t = t.replace('<div class="grid prods" id="grid"><div class="empty" style="grid-column:1/-1">جارٍ التحميل…</div></div>',
                          '<div class="grid prods" id="grid">%s</div>' % cards, 1)
            t = t.replace('<span id="cnt"></span>', '<span id="cnt" data-cnt="%d">%s</span>' % (len(gp), ar_count(len(gp), 'product')), 1)
            chips = size_chips(gid, gp)
            if chips:
                t = t.replace('<div class="szrow" id="sizes"></div>', '<div class="szrow" id="sizes">%s</div>' % chips, 1)
        if gp:
            il = {"@context": "https://schema.org", "@type": "ItemList",
                  "itemListElement": [{"@type": "ListItem", "position": k + 1, "name": str(x.get('name') or ''),
                                       "url": '%s/p/%s.html' % (BASE, x.get('id'))} for k, x in enumerate(gp)]}
            t = t.replace('<script src="app.js?v=20261226d', ld(il, 'static') + '<script src="app.js?v=20261226d', 1)
        if 'live-cat.js' not in t:
            t = t.replace('</body>', '<script src="/live-cat.js?v=5"></script></body>', 1)
        if not gp:
            _prev = ''
            try:
                _prev = io.open(SITE + '/c/%s.html' % gid, encoding='utf-8').read()
            except Exception:
                _prev = ''
            if 'class="p"' in _prev:
                # 2026-12-30: قسم ملهوش منتجات في البناء مايمسحش نسخة فيها منتجات
                n_c += 1
                continue
        write(SITE + '/c/%s.html' % gid, absolutize(t))
        n_c += 1
    print('prerendered %d products (frozen — الـWorker بيرندرها), %d categories' % (n_p, n_c))
    home(groups, products)
    sync_release()
    cats = build_cat_pages(groups, products)
    write_cats_json()
    link_check(groups, products)
    print('category pages: %d' % len(cats))
    REVIEWS = fetch_reviews()
    print('reviews: %d products have reviews (%d total)' % (len(REVIEWS), sum(len(v) for v in REVIEWS.values())))
    n_sm = sync_sitemap(products, groups, cats)
    print('sitemap: %d product/category urls' % n_sm)
    build_feed(products)
    # صفحات منتجات/أقسام اتشالت أو اتقفلت: تتحوّل لصفحة القسم بدل ما تفضل شغالة بمنتج مش موجود
    try:
        all_ids = [str(r.get('id')) for r in (api('products?select=id') or [])]
    except Exception:
        all_ids = None
    gone = prune(products, groups, all_ids)
    if gone:
        print('pruned %d pages: %s' % (len(gone), ' | '.join(gone[:6])))

def build_feed(products):
    """Google Merchant Center RSS 2.0 feed — unit price, one image per product, no shipping block."""
    import html as _html
    def x(v):
        return _html.escape(str(v or ''), quote=True)
    items, skipped, noimg = [], 0, []
    for p in products:
        pid = str(p.get('id') or '').strip()
        if not pid:
            continue
        price = price_of(p)
        if not price or price <= 0:
            skipped += 1
            continue
        name = str(p.get('name') or '').strip() or pid
        unit = p.get('qty_unit') or 'قطعة'
        mn = p.get('min_qty') or 1
        body = re.sub(r'<[^>]+>', ' ', str(p.get('description') or ''))
        body = re.sub(r'\s+', ' ', body).strip()
        if not body:
            body = name + ' — متوفر من شومصر بمقاسات وأسعار وحد أدنى واضح للكمية.'
        body = body[:4500] + ' أقل كمية للطلب %d %s.' % (int(mn), unit)
        clean = (p.get('images_clean') or p.get('images') or [None])[0]
        if not clean:
            noimg.append(pid)
            continue
        img = storage_url(clean)
        items.append(
            '  <item>\n'
            '    <g:id>%s</g:id>\n'
            '    <title>%s</title>\n'
            '    <description>%s</description>\n'
            '    <link>%s/p/%s</link>\n'  # 2026-12-30: بدون .html (الـ.html بيعمل 308 — جوجل يرفضه)
            '    <g:image_link>%s</g:image_link>\n'
            '    <g:price>%.2f EGP</g:price>\n'
            '    <g:availability>in_stock</g:availability>\n'
            '    <g:condition>new</g:condition>\n'
            '    <g:brand>ShowMasr</g:brand>\n'
            '    <g:identifier_exists>no</g:identifier_exists>\n'
            '    <g:google_product_category>Business &amp; Industrial &gt; Packaging &amp; Shipping Supplies</g:google_product_category>\n'
            '    <g:min_handling_time>2</g:min_handling_time>\n'
            '    <g:max_handling_time>5</g:max_handling_time>\n'
            '  </item>\n' % (x(pid), x(name), x(body), BASE, x(pid), x(img), float(price)))
    out = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n'
           ' <channel>\n'
           '  <title>ShowMasr — شومصر</title>\n'
           '  <link>%s/</link>\n'
           '  <description>مطابع وتغليف — بوكسات وشنط واستيكرات وكروت وطباعة</description>\n'
           '%s </channel>\n</rss>\n' % (BASE, ''.join(items)))
    io.open(SITE + '/feed.xml', 'w', encoding='utf-8').write(out)
    print('feed: %d items (%d no price, %d no image: %s)' % (len(items), skipped, len(noimg), ', '.join(noimg)))
    # 2026-12-27: بيانات النشاط (LocalBusiness) على كل صفحة مفهرسة — بيتنادى آخر البناء عشان
    # الصفحات المتولّدة (p/c/cat) تخرج وفيها البلوك من غير ما نلمس القالب كل مرة
    try:
        sys.path.insert(0, os.path.join(SITE, 'tools'))
        import localseo
        localseo.main()
    except Exception as e:
        print('localseo failed: ' + str(e), file=sys.stderr)
    verify_inline_js()
    return len(items)


def _build_catalog():
    """بيولّد data/catalog.json اللي الموقع بيقرا منه بدل سوبابيز (best-effort)."""
    try:
        sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tools'))
        import build_catalog
        build_catalog.main()
    except Exception as e:
        print('catalog build failed: %s' % e, file=sys.stderr)


if __name__ == '__main__':
    build()
    _build_catalog()
