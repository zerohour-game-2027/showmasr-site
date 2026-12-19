#!/usr/bin/env python3
"""Prerender static product (/p/<id>.html) and category (/c/<g>.html) pages."""
import io, json, os, html, urllib.request

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SB = 'https://lxurfcqzxcszkodlatls.supabase.co'
KEY = os.environ.get('SUPABASE_KEY') or 'sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6'
BASE = 'https://showmasr.com'
IMG = SB + '/storage/v1/object/public/product-images/'
COVER_BASE = SB + '/storage/v1/object/public/site/v1/cat/'
COVERS = {'g-box','g-bags','g-couche','g-cards','g-sticker','g-zipper','g-brochure'}

def api(path):
    req = urllib.request.Request(SB + '/rest/v1/' + path,
                                 headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY})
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
    if imgs: return IMG + str(imgs[0])
    g = p.get('group_id')
    return (COVER_BASE + str(g) + '.jpg') if g else None

def ld(obj, tag):
    return '<script type="application/ld+json" data-ld="%s">%s</script>' % (tag, json.dumps(obj, ensure_ascii=False))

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
    if image:
        t = t.replace('<meta property="og:image" content="https://showmasr.com/og-image.jpg">',
                      '<meta property="og:image" content="%s">' % esc(image), 1)
        t = t.replace('<meta name="twitter:image" content="https://showmasr.com/og-image.jpg">',
                      '<meta name="twitter:image" content="%s">' % esc(image), 1)
    return t

REL_FIX = [('src="app.js?', 'src="/app.js?'), ('src="auth.js?', 'src="/auth.js?'),
           ('src="i18n.js?', 'src="/i18n.js?'), ('href="styles.css?', 'href="/styles.css?')]

def absolutize(t):
    for a, b in REL_FIX:
        t = t.replace(a, b)
    return t

def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with io.open(path, 'w', encoding='utf-8') as f:
        f.write(text)


def card_html(p, gid):
    pid = str(p.get('id') or '')
    img = image_of(p)
    unit = p.get('qty_unit') or 'قطعة'
    price = price_of(p)
    mn = p.get('min_qty') or 1
    name = str(p.get('name') or '')
    printed = (' · مطبوع من ' + money(p.get('print_min'))) if p.get('print_min') else ''
    im = ('<img src="%s" alt="%s" loading="lazy">' % (esc(img), esc(name))) if img else ''
    return ('<a class="p" target="_blank" rel="noopener" href="/p/%s.html"><div class="im">%s</div>'
            '<div class="bd"><div class="nm">%s</div>'
            '<div class="pr"><b>%s ج.م</b><span>/ %s</span></div>'
            '<div class="mins">ساده من %s %s%s</div></div></a>'
            % (esc(pid), im, esc(name), money(price), esc(unit), money(mn), esc(unit), printed))

def build():
    prod_tpl = io.open(SITE + '/product.html', encoding='utf-8').read()
    cat_tpl = io.open(SITE + '/category.html', encoding='utf-8').read()
    products = api('products?select=*,product_materials(name,prices,active)&active=eq.true&order=sort.asc')
    groups = api('product_groups?select=*&active=eq.true')
    gname = {g['id']: (g.get('name') or '') for g in groups}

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
        gname_s = p.get('cat') or gname.get(gid) or 'القسم'

        t = set_head(prod_tpl, HEAD_REPL, title, desc[:158], url, img)
        t = t.replace('<meta charset="utf-8">',
                      '<meta charset="utf-8"><script>window.__PID=%s;</script>' % json.dumps(pid), 1)
        prod_ld = {"@context": "https://schema.org", "@type": "Product", "name": name, "sku": pid,
                   "url": url, "brand": {"@type": "Brand", "name": "شومصر"}, "description": desc}
        if img: prod_ld['image'] = [img]
        if price > 0:
            prod_ld['offers'] = {"@type": "Offer", "price": money(price), "priceCurrency": "EGP",
                                 "url": url, "availability": "https://schema.org/InStock",
                                 "itemCondition": "https://schema.org/NewCondition",
                                 "seller": {"@type": "Organization", "name": "شومصر"}}
        items = [{"@type": "ListItem", "position": 1, "name": "الرئيسية", "item": BASE + "/"}]
        if gid:
            items.append({"@type": "ListItem", "position": 2, "name": gname_s,
                          "item": '%s/c/%s.html' % (BASE, gid)})
        items.append({"@type": "ListItem", "position": len(items) + 1, "name": name, "item": url})
        bc = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": items}
        static_ld = ld(prod_ld, 'static') + ld(bc, 'static')
        t = t.replace('<script src="app.js?v=', static_ld + '<script src="app.js?v=', 1)
        block = ('<div class="info"><h1>%s</h1><div class="price"><b>%s ج.م</b><span>/ %s</span></div>'
                 '<div class="min">أقل كمية %s %s</div><p style="margin-top:10px">%s</p></div>'
                 % (esc(name), money(price), esc(unit), money(mn), esc(unit), esc(desc)))
        crumb = ('<a href="/">الرئيسية</a> / <a href="/c/%s.html">%s</a> / <b style="color:var(--ink)">%s</b>'
                 % (esc(str(gid or '')), esc(gname_s), esc(name)))
        t = t.replace('<div class="crumb" id="crumb"></div>', '<div class="crumb" id="crumb">%s</div>' % crumb, 1)
        t = t.replace('<div class="pd" id="pd"><div class="empty">جارٍ التحميل…</div></div>', '<div class="pd" id="pd">%s</div>' % block, 1)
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
        cover = (COVER_BASE + gid + '.jpg') if gid in COVERS else None
        t = set_head(cat_tpl, CAT_HEAD_REPL, title, desc[:158], url, cover)
        t = t.replace('<meta charset="utf-8">',
                      '<meta charset="utf-8"><script>window.__GID=%s;</script>' % json.dumps(gid), 1)
        items = [{"@type": "ListItem", "position": 1, "name": "الرئيسية", "item": BASE + "/"},
                 {"@type": "ListItem", "position": 2, "name": name, "item": url}]
        bc = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": items}
        t = t.replace('<script src="app.js?v=', ld(bc, 'static') + '<script src="app.js?v=', 1)
        crumb = ('<a href="/">الرئيسية</a> / <a href="/#%s">%s</a> / <b style="color:var(--ink)">%s</b>'
                 % (esc(cat), esc(cat), esc(name)))
        t = t.replace('<div class="crumb" id="crumb"></div>', '<div class="crumb" id="crumb">%s</div>' % crumb, 1)
        t = t.replace('<h1 id="ttl">القسم</h1>', '<h1 id="ttl">%s</h1>' % esc(name), 1)
        if cover:
            gcount = len([x for x in products if x.get('group_id') == gid])
            banner = ('<img src="%s" alt="%s"><div class="ov"><strong class="bh1">%s</strong>'
                      '<p>%d منتج · الأسعار بالوحدة وحدود الكمية مكتوبة على كل منتج</p></div>'
                      % (esc(cover), esc(name), esc(name), gcount))
            t = t.replace('<div class="banner" id="banner" style="display:none"></div>',
                          '<div class="banner" id="banner">%s</div>' % banner, 1)
        gp = [x for x in products if x.get('group_id') == gid]
        gp.sort(key=lambda x: (x.get('sort') if isinstance(x.get('sort'), (int, float)) else 0))
        if gp:
            cards = ''.join(card_html(x, gid) for x in gp)
            t = t.replace('<div class="grid prods" id="grid"><div class="empty" style="grid-column:1/-1">جارٍ التحميل…</div></div>',
                          '<div class="grid prods" id="grid">%s</div>' % cards, 1)
            t = t.replace('<span id="cnt"></span>', '<span id="cnt">%d منتج</span>' % len(gp), 1)
        write(SITE + '/c/%s.html' % gid, absolutize(t))
        n_c += 1
    print('prerendered %d products, %d categories' % (n_p, n_c))

if __name__ == '__main__':
    build()
