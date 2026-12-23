# -*- coding: utf-8 -*-
"""يبني llms.txt من الداتابيز نفسها (أقسام + منتجات + مقالات) عشان ميشاورش على صفحات قديمة."""
import json, urllib.request, io, re, os
SB='https://lxurfcqzxcszkodlatls.supabase.co'
KEY='sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6'
BASE='https://showmasr.com'

def get(path):
    r=urllib.request.Request(SB+'/rest/v1/'+path, headers={'apikey':KEY,'Authorization':'Bearer '+KEY})
    return json.loads(urllib.request.urlopen(r, timeout=45).read())

groups=get('product_groups?select=id,name,cat,sort,active&active=eq.true&order=sort.asc')
prods=get('products?select=id,name,group_id,hot,active,sort&active=eq.true&order=sort.asc')
posts=get('posts?select=slug,title,excerpt,status&status=eq.published&order=published_at.desc')

CAT_AR={'تغليف':'التغليف','طباعة':'الطباعة','دعاية':'الدعاية والإعلان'}
L=[]
L.append('# ShowMasr')
L.append('')
L.append('> شومصر بتعمل تغليف وطباعة ودعاية في مصر، القاهرة والجيزة. واتساب: 01270203871 — الخط الساخن: 01287777379.')
L.append('')
L.append('## الرئيسية')
L.append('- [الرئيسية](%s/): نظرة سريعة على خدمات شومصر والأقسام والمنتجات.' % BASE)
L.append('- [تحميل تطبيق الأندرويد](%s/download.html): أحدث نسخة من تطبيق شومصر للأندرويد.' % BASE)
L.append('- [اطلب إعلان](%s/ad-request.html): فورم طلب إعلان أو حملة دعائية.' % BASE)
L.append('')
by_cat={}
for g in groups:
    by_cat.setdefault(g.get('cat') or 'تغليف', []).append(g)
for cat in ('تغليف','طباعة','دعاية'):
    gs=by_cat.get(cat) or []
    if not gs: continue
    L.append('## %s' % CAT_AR.get(cat,cat))
    for g in gs:
        n=len([p for p in prods if p.get('group_id')==g['id']])
        if n==0: continue
        L.append('- [%s](%s/c/%s.html): %d منتج.' % (g['name'], BASE, g['id'], n))
    L.append('')
hot=[p for p in prods if p.get('hot')][:12]
if hot:
    L.append('## منتجات مطلوبة')
    for p in hot:
        L.append('- [%s](%s/p/%s.html)' % (p['name'], BASE, p['id']))
    L.append('')
L.append('## المدونة')
L.append('- [المدونة](%s/blog/): مقالات عن الورق والمقاسات والطباعة.' % BASE)
for p in posts:
    t=(p.get('title') or '').strip()
    ex=(p.get('excerpt') or '').strip().replace('\n',' ')
    L.append('- [%s](%s/blog/%s.html)%s' % (t, BASE, p['slug'], (': '+ex[:150]) if ex else ''))
L.append('')
L.append('## الطلبات والمساعدة')
L.append('- [تتبع الطلب](%s/track.html): تتبع حالة الطلب برقم الطلب.' % BASE)
L.append('- [طلباتي](%s/orders.html): كل طلباتك وتفاصيلها.' % BASE)
L.append('- [المساعدة والأسئلة](%s/support.html): أسئلة شائعة وطلب دعم وشات مع الفريق.' % BASE)
L.append('- [تواصل معنا](%s/contact.html): أرقام التواصل والواتساب.' % BASE)
L.append('')
L.append('## قانوني')
L.append('- [سياسة الخصوصية](%s/privacy.html)' % BASE)
L.append('- [الشروط والأحكام](%s/terms.html)' % BASE)
io.open(os.path.join(os.path.dirname(__file__),'..','llms.txt'),'w',encoding='utf-8').write('\n'.join(L)+'\n')
print('llms.txt: %d lines, %d groups, %d products, %d posts' % (len(L), len(groups), len(prods), len(posts)))
