# -*- coding: utf-8 -*-
"""ShowMasr blog builder.
Reads /tmp/site/blog/posts.json -> writes blog/index.html, blog/<slug>.html,
and regenerates sitemap.xml (site URLs + /blog/ + every article).
Post fields: slug, title, desc, date (YYYY-MM-DD), image (absolute or /path),
body (HTML string), related (list of {href,label}).
"""
import io,json,re,html,os,sys,urllib.request
SITE=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BLOG=SITE+'/blog'
def article_count(n):
    """Arabic plural: 0 / 1 / 2 / 3-10 / 11+ — الأرقام لاتينية زي باقي الموقع"""
    if n == 0:
        return 'مفيش مقالات'
    if n == 1:
        return 'مقال واحد'
    if n == 2:
        return 'مقالين'
    if 3 <= n <= 10:
        return '%d مقالات' % n
    return '%d مقال' % n


# أرقام النسخ بقت في مكان واحد: sitever.json (وبتتطبق على كل الصفحات عن طريق tools/setver.py)
def _sitever():
    try:
        return json.load(io.open(os.path.join(SITE,'sitever.json'),encoding='utf-8'))
    except Exception:
        return {}
_SV=_sitever()
VER=_SV.get('auth','20261227a')          # auth.js
APP_VER=_SV.get('app','20261227d')       # app.js
I18N_VER=_SV.get('i18n','20261225b')     # i18n.js
CSS_VER=_SV.get('css','20261223n')       # styles.css
try:
    sys.path.insert(0,os.path.join(SITE,'tools'))
    import setver
except Exception:
    setver=None
BASE='https://showmasr.com'

def esc(s): return html.escape(s or '', quote=True)

HEAD_CSS = """<style>
.art{max-width:780px;margin:10px auto 40px}
.art h1{font-size:31px;font-weight:900;line-height:1.5;margin:14px 0 10px}
.art .ameta{color:var(--mut);font-size:12.5px;margin-bottom:18px}
.art .ahero{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:20px;display:block;margin:0 0 22px}
.art .abody{font-size:16px;line-height:2.05;color:var(--ink2)}
.art .abody h2{font-size:21px;font-weight:900;margin:26px 0 10px;color:var(--ink)}
.art .abody h3{font-size:17.5px;font-weight:800;margin:20px 0 8px;color:var(--ink)}
.art .abody p{margin:0 0 14px}
.art .abody ul,.art .abody ol{margin:0 0 14px;padding-inline-start:22px}
.art .abody li{margin-bottom:7px}
.art .abody img{width:100%;border-radius:16px;margin:10px 0 16px}
.art .arel{margin-top:26px;padding:16px 18px;border:1px solid var(--line);border-radius:16px;background:var(--card)}
.art .arel b{display:block;font-size:14px;margin-bottom:8px}
.art .arel a{display:inline-block;margin:4px 10px 4px 0;font-weight:700;color:var(--or)}
.bgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px}
.bcard{display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden;box-shadow:0 8px 22px rgba(31,25,18,.06);transition:transform .25s,box-shadow .25s}
.bcard:hover{transform:translateY(-3px);box-shadow:0 16px 34px rgba(31,25,18,.12)}
.bcard .im{aspect-ratio:16/9;background:linear-gradient(135deg,#FFE2CE,#FFD1E4);overflow:hidden}
.bcard .im img{width:100%;height:100%;object-fit:cover;display:block}
.bcard .bd{padding:14px 16px 18px;display:flex;flex-direction:column;gap:6px}
.bcard .bd b{font-size:15.5px;font-weight:800;line-height:1.65}
.bcard .bd .d{font-size:11.5px;color:var(--mut)}
.bcard .bd p{margin:0;font-size:12.5px;color:var(--mut);line-height:1.85}
@media(max-width:640px){.art h1{font-size:24px}.art .abody{font-size:15px}}
</style>"""


def lang_attrs(ar,en='',fr='',de=''):
    """data-nar/nen/nfr/nde — i18n.js بيبدل النص حسب اللغة، والعربي هو الاحتياطي"""
    a=' data-notr data-nar="%s"' % esc(ar)
    for suf,val in (('en',en),('fr',fr),('de',de)):
        if val: a+=' data-n%s="%s"' % (suf,esc(val))
    return a

def page_head(title,desc,canon,og_img,extra='',ogtype='article'):
    et,ed=esc(title),esc(desc)
    return ('<!doctype html><html lang="ar" dir="rtl"><head><link rel="preconnect" href="https://lxurfcqzxcszkodlatls.supabase.co" crossorigin><link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin><script src="/errlog.js?v=3"></script><script src="/ga.js?v=1" async></script><script src="/fbpixel.js?v=1" async></script><meta charset="utf-8">'
      '<meta name="viewport" content="width=device-width,initial-scale=1">'
      '<script>try{if(localStorage.getItem("smTheme")==="dark")document.documentElement.setAttribute("data-theme","dark");}catch(e){}</script>'
      f'<title>{title}</title><meta name="description" content="{ed}">'
      f'<link rel="stylesheet" href="../styles.css?v={CSS_VER}"><link rel="canonical" href="{canon}">'
      f'<meta property="og:type" content="{ogtype}"><meta property="og:site_name" content="شومصر">'
      f'<meta property="og:locale" content="ar_EG"><meta property="og:title" content="{et}">'
      f'<meta property="og:description" content="{ed}"><meta property="og:url" content="{canon}">'
      f'<meta property="og:image" content="{og_img}"><meta property="og:image:width" content="1200">'
      f'<meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">'
      f'<meta name="twitter:title" content="{et}"><meta name="twitter:description" content="{ed}">'
      f'<meta name="twitter:image" content="{og_img}">'
      '<link rel="alternate" type="application/rss+xml" title="ShowMasr blog" href="/blog/rss.xml"><link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#FF8A3D">'
      '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">'
      '<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48 64x64 128x128 256x256">'
      '<link rel="icon" type="image/png" sizes="48x48" href="/icon-48.png">'
      '<link rel="icon" type="image/png" sizes="96x96" href="/icon-96.png">'
      '<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">'
      f'<link rel="icon" type="image/png" sizes="512x512" href="/icon-512.png">{extra}'
      f'{HEAD_CSS}</head>')

def shell_open(): return '<body><div id="hd"></div><main class="wrap">'
def shell_js():
    return (f'<script src="../ordertext.js?v={APP_VER}"></script><script src="../app.js?v={APP_VER}"></script><script src="../auth.js?v={VER}"></script>'
            f'<script src="../i18n.js?v={I18N_VER}"></script><script>'
            "document.getElementById('hd').innerHTML=SM.header('');"
            "document.getElementById('ft').innerHTML=SM.footer();"
            "document.getElementById('ct').innerHTML=SM.contact();</script></body></html>")
def shell_close(): return '</main><div id="ft"></div><div id="ct"></div>'

def fmt_date(d):
    y,m,dd=d.split('-'); return f'{dd}/{m}/{y}'

NAMES={}   # id -> {ar,en,fr,de} لأسماء المنتجات والأقسام (الداتا هي المصدر، مش ترجمة آلية)

def _names_map():
    """أسماء المنتجات والأقسام باللغات من سوبابيز — عشان بلوك «روابط مفيدة» يبقى مترجم بلا ترجمة آلية."""
    out={}
    for path,prefix in (('products','p-'),('product_groups','g-')):
        try:
            url=(SB+'/rest/v1/'+path+'?select=id,name,name_en,name_fr,name_de')
            req=urllib.request.Request(url,headers={'apikey':KEY,'Authorization':'Bearer '+KEY})
            for r in json.loads(urllib.request.urlopen(req,timeout=60).read().decode()):
                i=str(r.get('id') or '').strip()
                if i: out[i]={'ar':r.get('name') or '','en':r.get('name_en') or '','fr':r.get('name_fr') or '','de':r.get('name_de') or ''}
        except Exception as e:
            print('names fetch failed ('+path+'): '+str(e),file=sys.stderr)
    return out

BLOGI18N={}   # slug -> {ar,en,fr,de} لعناوين المقالات (روابط «روابط مفيدة» بين المقالات)

def rel_link(r, names):
    """رابط في «روابط مفيدة»: اللابل بيتترجم من الداتا (name_en/fr/de) أو من عنوان المقال، وبيرجع للعربي لو مفيش."""
    href=str(r.get('href') or ''); label=str(r.get('label') or '')
    ar,en,fr,de=label,'','',''
    m=re.match(r'^/blog/([^/]+)\.html$',href)
    if m and m.group(1) in BLOGI18N:
        n=BLOGI18N[m.group(1)]; ar=n['ar'] or label; en=n['en']; fr=n['fr']; de=n['de']
    else:
     m=re.match(r'^/p/([^/]+)\.html$',href)
     if m and m.group(1) in names:
        n=names[m.group(1)]; ar=n['ar'] or label; en=n['en']; fr=n['fr']; de=n['de']
     else:
        m=re.match(r'^/c/([^/]+)\.html$',href)
        if m and m.group(1) in names:
            n=names[m.group(1)]
            en=('All '+n['en']) if n['en'] else ''
            fr=('Tous les '+n['fr']) if n['fr'] else ''
            de=('Alle '+n['de']) if n['de'] else ''
    return f'<a href="{esc(href)}"{lang_attrs(ar,en,fr,de)}>{esc(label)}</a>'

def build_index(posts):
    canon=BASE+'/blog/'
    cards=''.join(
      f'<a class="bcard" href="{p["slug"]}.html"><div class="im">'
      f'<img src="{p.get("image") or "/og-image.jpg"}" alt=""></div>'
      f'<div class="bd"><b{lang_attrs(p["title"],p.get("t_en",""),p.get("t_fr",""),p.get("t_de",""))}>{esc(p["title"])}</b><div class="d">{fmt_date(p["date"])}</div>'
      f'<p{lang_attrs(p.get("excerpt") or p.get("desc",""),p.get("d_en",""),p.get("d_fr",""),p.get("d_de",""))}>{esc(p.get("excerpt") or p.get("desc",""))}</p></div></a>' for p in posts)
    empty=('<div class="empty" style="padding:34px 0;text-align:center;color:var(--mut);line-height:2">'
           'لسه مفيش مقالات منشورة.<br>أول مقال هيظهر هنا أول ما ينشر.</div>')
    body=(shell_open()
      +'<div class="crumb"><a href="/">الرئيسية</a> / <b style="color:var(--ink)">المدونة</b></div>'
      +'<section class="sec" style="margin-top:14px"><div class="hd"><h1>المدونة</h1>'
      +f'<span>{article_count(len(posts))}</span></div>'
      +'<p'+lang_attrs('مقالات عن التغليف والطباعة: مقاسات، خامات، وأفكار تخلي شغلك يبان أحسن.',
          'Articles on packaging and printing: sizes, materials, and ideas that make your work look better.',
          'Articles sur l\'emballage et l\'impression : formats, matières et idées pour valoriser votre travail.',
          'Artikel über Verpackung und Druck: Größen, Materialien und Ideen, die Ihre Arbeit besser aussehen lassen.')
      +' style="color:var(--mut);font-size:14px;line-height:1.9;margin:-6px 0 18px">مقالات عن التغليف والطباعة: مقاسات، خامات، وأفكار تخلي شغلك يبان أحسن.</p>'
      +(f'<div class="bgrid">{cards}</div>' if posts else empty)
      +'</section>'+shell_close())
    head=page_head('المدونة — شومصر','مقالات شومصر عن التغليف والطباعة: مقاسات وخامات وأفكار للعرض والتغليف.',canon,BASE+'/og-image.jpg',ogtype='website')
    return head+body+shell_js()

def _cat_g(gid):
    """القسم ليه صفحة ثابتة /c/<id>.html؟ لو لأ نسيب رابط category.html?g= زي ما هو (ما نعملش لينك 404)."""
    return ('/c/%s.html' % gid) if os.path.exists(SITE + '/c/' + gid + '.html') else ('/category.html?g=' + gid)

def fix_links(t):
    """روابط المنتجات/الأقسام تروح على الصفحات الثابتة بس (مفيش ?g= ولا ?c=)"""
    t=re.sub(r'href="(?:https://showmasr\.com)?/?category\.html\?g=([A-Za-z0-9_-]+)"', lambda m: 'href="'+_cat_g(m.group(1))+'"', t)
    t=re.sub(r'href="(?:https://showmasr\.com)?/?groups\.html\?c=%D8%AA%D8%BA%D9%84%D9%8A%D9%81"', 'href="/cat/packaging.html"', t)
    t=re.sub(r'href="(?:https://showmasr\.com)?/?groups\.html\?c=%D8%B7%D8%A8%D8%A7%D8%B9%D8%A9"', 'href="/cat/printing.html"', t)
    t=re.sub(r'href="(?:https://showmasr\.com)?/?groups\.html\?c=%D8%AF%D8%B9%D8%A7%D9%8A%D8%A9"', 'href="/cat/ads.html"', t)
    return t

def build_post(p):
    canon=f'{BASE}/blog/{p["slug"]}.html'
    img=p.get('image') or '/og-image.jpg'
    og=img if img.startswith('http') else BASE+img
    _card=SITE+'/blog/og/'+p['slug']+'.jpg'
    if os.path.exists(_card):
        og=BASE+'/blog/og/'+p['slug']+'.jpg'
    rel=fix_links(''.join(rel_link(r,NAMES) for r in (p.get('related') or [])))
    ld={"@context":"https://schema.org","@type":"Article","headline":p['title'],
        "description":p.get('desc',''),"datePublished":p['date'],"dateModified":p.get('date'),
        "inLanguage":"ar","mainEntityOfPage":{"@type":"WebPage","@id":canon},
        "image":[og],"author":{"@type":"Organization","name":"شومصر","url":BASE},
        "publisher":{"@type":"Organization","name":"شومصر","url":BASE,
                     "logo":{"@type":"ImageObject","url":BASE+"/icon-512.png"}}}
    extra='<script type="application/ld+json">'+json.dumps(ld,ensure_ascii=False)+'</script>'
    head=page_head(p['title']+' — شومصر',p.get('desc',''),canon,og,extra)
    body=(shell_open()
      +'<div class="crumb"><a href="/">الرئيسية</a> / <a href="index.html">المدونة</a> / '
      +f'<b style="color:var(--ink)">{esc(p["title"])}</b></div>'
      +'<article class="art">'
      +f'<h1{lang_attrs(p["title"],p.get("t_en",""),p.get("t_fr",""),p.get("t_de",""))}>{esc(p["title"])}</h1>'
      +f'<div class="ameta">{fmt_date(p["date"])} · شومصر</div>'
      +(f'<img class="ahero" src="{img}" alt="">' if img else '')
      +f'<div class="abody">{fix_links(p.get("body",""))}</div>'
      +(f'<div class="arel"><b'+lang_attrs('روابط مفيدة','Useful links','Liens utiles','Nützliche Links')+'>روابط مفيدة</b>'+rel+'</div>' if rel else '')
      +'</article>'+shell_close())
    return head+body+shell_js()

def build_rss(posts):
    items=''
    for p in posts:
        u=BASE+'/blog/'+p['slug']  # 2026-12-30: لينك نضيف (الـ.html بيعمل 308)
        _card=SITE+'/blog/og/'+p['slug']+'.jpg'
        im=BASE+'/blog/og/'+p['slug']+'.jpg' if os.path.exists(_card) else (p.get('image') or BASE+'/og-image.jpg')
        items+=('<item><title>'+esc(p['title'])+'</title><link>'+u+'</link>'
                '<guid isPermaLink="true">'+u+'</guid>'
                '<pubDate>'+p['date']+'T09:00:00+02:00</pubDate>'
                '<description>'+esc(p.get('excerpt') or p.get('desc',''))+'</description>'
                '<enclosure url="'+esc(im)+'" type="image/jpeg"/></item>')
    return ('<?xml version="1.0" encoding="UTF-8"?>'
            '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>'
            '<title>مدونة شومصر</title><link>'+BASE+'/blog/</link>'
            '<description>مقالات شومصر عن التغليف والطباعة: مقاسات، خامات، وأفكار.</description>'
            '<language>ar</language>'
            '<atom:link href="'+BASE+'/blog/rss.xml" rel="self" type="application/rss+xml"/>'
            +items+'</channel></rss>')

def build_sitemap(posts):
    sm=io.open(SITE+'/sitemap.xml',encoding='utf-8').read()
    # strip any previously added blog entries
    sm=re.sub(r'\s*<url>\s*<loc>https://showmasr\.com/blog/[^<]*</loc>.*?</url>','',sm,flags=re.S)
    today=max([p['date'] for p in posts],default='2026-12-17')
    entries=[('https://showmasr.com/blog/',today)]+[(f'https://showmasr.com/blog/{p["slug"]}.html',p['date']) for p in posts]
    block=''.join(f'\n  <url>\n    <loc>{u}</loc>\n    <lastmod>{d}</lastmod>\n  </url>' for u,d in entries)
    return sm.replace('</urlset>',block+'\n</urlset>')

SB='https://lxurfcqzxcszkodlatls.supabase.co'
KEY=os.environ.get('SUPABASE_KEY') or 'sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6'

def fetch_posts():
    url=(SB+'/rest/v1/posts?select=slug,title,title_en,title_fr,title_de,description,description_en,description_fr,description_de,'
         'body_html,cover_image_url,published_at&status=eq.published&order=published_at.desc')
    req=urllib.request.Request(url,headers={'apikey':KEY,'Authorization':'Bearer '+KEY})
    rows=json.loads(urllib.request.urlopen(req,timeout=60).read().decode())
    try:
        _loc=json.load(io.open(BLOG+'/posts.json',encoding='utf-8'))
        _rel={q['slug']:(q.get('related') or []) for q in _loc}
        _exc={q['slug']:(q.get('excerpt') or '') for q in _loc}
    except Exception:
        _rel={}
    out=[]
    for r in rows:
        if not r.get('slug') or not r.get('title'): continue
        out.append({'slug':r['slug'],'title':r['title'],'desc':r.get('description') or '',
                    't_en':r.get('title_en') or '','t_fr':r.get('title_fr') or '','t_de':r.get('title_de') or '',
                    'd_en':r.get('description_en') or '','d_fr':r.get('description_fr') or '','d_de':r.get('description_de') or '',
                    'excerpt':r.get('excerpt') or _exc.get(r['slug']) or (r.get('description') or ''),'date':(r.get('published_at') or '')[:10],
                    'image':r.get('cover_image_url') or '/og-image.jpg',
                    'body':r.get('body_html') or '','related':r.get('related') or _rel.get(r['slug'],[])})
    return out

def apply_i18n(posts):
    """ترجمات العناوين والمقتطفات المكتوبة بإيد (blog/posts_i18n.json).
    أي عمود فاضي جاي من الداتا (title_en/fr/de) بيتملى من الملف ده، فاللي في الداتا دايمًا بيكسب."""
    try:
        tr=json.load(io.open(BLOG+'/posts_i18n.json',encoding='utf-8'))
    except Exception as e:
        print('posts_i18n.json not loaded: '+str(e),file=sys.stderr)
        return posts
    for p in posts:
        t=tr.get(p.get('slug') or '') or {}
        for k in ('t_en','t_fr','t_de','d_en','d_fr','d_de'):
            if not (p.get(k) or '').strip() and t.get(k):
                p[k]=t[k]
    return posts

def main():
    try:
        posts=fetch_posts()
        print('posts from Supabase:',len(posts))
    except Exception as e:
        print('Supabase read failed ('+str(e)+'), falling back to posts.json',file=sys.stderr)
        posts=json.load(io.open(BLOG+'/posts.json',encoding='utf-8'))
    posts=apply_i18n(posts)
    posts=sorted(posts,key=lambda p:p['date'],reverse=True)
    global NAMES, BLOGI18N
    NAMES=_names_map()
    BLOGI18N={p['slug']:{'ar':p.get('title') or '','en':p.get('t_en') or '','fr':p.get('t_fr') or '','de':p.get('t_de') or ''} for p in posts}
    print('localized names:',len(NAMES))
    io.open(BLOG+'/index.html','w',encoding='utf-8').write(build_index(posts))
    for p in posts:
        io.open(f'{BLOG}/{p["slug"]}.html','w',encoding='utf-8').write(build_post(p))
    sm=build_sitemap(posts)
    io.open(SITE+'/sitemap.xml','w',encoding='utf-8').write(sm)
    io.open(BLOG+'/rss.xml','w',encoding='utf-8').write(build_rss(posts))
    if setver:
        setver.apply_versions()   # ما نسيبش صفحات المدونة برقم نسخة قديم
    # 2026-12-30: بلوك LocalBusiness (بيانات منظمة) بيتحط بعد البناء — أي بناء مدونة
    # كان بيشيله من المقالات لأنه بيبدأ من الهيدر الجديد. المصدر الوحيد: tools/localseo.py
    try:
        sys.path.insert(0,os.path.join(SITE,'tools'))
        import localseo
        print('localseo:',localseo.main(),'pages updated')
    except Exception as e:
        print('localseo failed: '+str(e),file=sys.stderr)
    print('built index +',len(posts),'posts; sitemap urls:',io.open(SITE+'/sitemap.xml',encoding='utf-8').read().count('<loc>'))

if __name__=='__main__': main()
