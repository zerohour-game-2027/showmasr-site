# -*- coding: utf-8 -*-
"""يبني data/catalog.json من سوبابيز — الموقع بيقرا الكتالوج من الملف ده بدل /rest/v1/products.
سوبابيز تفضل للكتابة بس (طلبات، حسابات، دعم، تقييمات). الملف بيتولّد في البناء."""
import io, json, os, re, sys, time, urllib.request

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SB = 'https://lxurfcqzxcszkodlatls.supabase.co'
KEY = 'sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6'
OUT = os.path.join(SITE, 'data', 'catalog.json')

# صفوف الفحص (نفس قاعدة seo/build.py) مالهاش مكان في الكتالوج — التطبيقات بتقراه
TEST_RE = re.compile(r'(^|[-_\s])(qa|test|preflight|del|delete|parity|zz)([-_\s]|$)', re.I)
# كلمات عربي بتدل على صف فحص/تجربة — الفلتر الإنجليزي لوحده مابيمسكهاش
TEST_AR = ('فحص', 'تجرب', 'اختبار')


def is_test_row(pid, name=''):
    if TEST_RE.search(str(pid or '')) or TEST_RE.search(str(name or '')):
        return True
    blob = '%s %s' % (pid or '', name or '')
    if any(w in blob for w in TEST_AR):
        return True
    n = str(name or '').strip().lower()
    return n.startswith('qa ') or n.startswith('test ')

PRODUCT_FIELDS = ('id,name,name_en,name_fr,name_de,cat,group_id,base,per,opt1,images,min_qty,step,qty_unit,'
                  'print_min,print_mode,print_enabled,tiers,qty_discounts,print_color_names,description,'
                  'product_materials(name,prices,active)')


def get(path):
    req = urllib.request.Request(SB + '/rest/v1/' + path,
                                 headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY})
    return json.loads(urllib.request.urlopen(req, timeout=60).read().decode())


def main():
    parts = {
        'products': 'products?select=' + PRODUCT_FIELDS + '&active=eq.true&order=sort.asc,created_at.desc',
        'groups': 'product_groups?select=*&active=eq.true&order=sort.asc',
        'print_options': 'print_options?select=id,name,note,sort,active&active=eq.true&order=sort',
        'settings': 'settings?select=*',
        'ads': 'ads?select=*&status=eq.live&archived_at=is.null&order=sort.asc',
        'categories': 'categories?select=id,name,name_en,image_url,visible,sort&visible=eq.true&order=sort.asc',
        'platforms': 'platforms?select=id,name,url,icon,sort,visible&order=sort.asc',
    }
    out = {'generated_at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}
    for k, q in parts.items():
        try:
            out[k] = get(q)
        except Exception as e:
            print('catalog: %s failed (%s)' % (k, e), file=sys.stderr)
            out[k] = []
    # نسخ التطبيقات: من settings مباشرة — بديل release.json المكتوب بإيد
    rel = {}
    for row in (out.get('settings') or []):
        k = row.get('key')
        if k in ('release_customer', 'release_admin'):
            rel[k] = row.get('value')
    out['products'] = [p for p in (out.get('products') or []) if not is_test_row(p.get('id'), p.get('name'))]
    # نفس القاعدة على الأقسام والفئات: صف فحص/تجربة مايدخلش الكتالوج خالص
    out['groups'] = [g for g in (out.get('groups') or []) if not is_test_row(g.get('id'), g.get('name'))]
    out['categories'] = [c for c in (out.get('categories') or []) if not is_test_row(c.get('id'), c.get('name'))]
    # نصوص أوصاف لسه في الداتابيز بالصيغة القديمة (بتوحي إن السعر مبدئي).
    # مطابقة بالحرف الكامل بس. أول ما الصف يتعدل في الداتابيز يبقى مالهوش أثر.
    DESC_FIXES = {
        '• التسعير بيتحدد من فريق شومصر حسب المقاس والكمية، والإجمالي بيظهر مبدئي لحد ما نأكده.':
        '• يُحدَّد السعر حسب المقاس والكمية، ويُبلَّغ به العميل قبل التنفيذ.',
    }
    for _p in out['products']:
        _d = _p.get('description')
        if isinstance(_d, str) and _d:
            for _a, _b in DESC_FIXES.items():
                if _a in _d:
                    _p['description'] = _d = _d.replace(_a, _b)
    # مفاتيح داخلية مش للعرض — الملف عام، فالفلاج بتاع البناء مايدخلش
    HIDDEN = {'site_build_request'}
    out['settings'] = [r for r in (out.get('settings') or []) if str(r.get('key')) not in HIDDEN]
    out['release_customer'] = rel.get('release_customer')
    out['release_admin'] = rel.get('release_admin')
    # 2026-12-29: بادئة صورة مكرّرة (showmasr.com/img/m/img/...) كانت بتطلّع 404 —
    # بنصلّحها هنا وقت البناء بدل ما نعدّل صفوف الداتابيز.
    def _fiximg(u):
        if not isinstance(u, str) or not u:
            return u
        return u.replace('showmasr.com/img/m/', 'showmasr.com/m/').replace('//img/m/', '//m/')
    for _c in (out.get('categories') or []):
        _c['image_url'] = _fiximg(_c.get('image_url'))
    for _g in (out.get('groups') or []):
        _g['image_url'] = _fiximg(_g.get('image_url'))
    for _p2 in out['products']:
        if isinstance(_p2.get('images'), list):
            _p2['images'] = [_fiximg(x) for x in _p2['images']]
    for _a in (out.get('ads') or []):
        for _k in ('image_url', 'image', 'img'):
            if _k in _a:
                _a[_k] = _fiximg(_a.get(_k))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    io.open(OUT, 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    print('catalog: %d bytes · products %d · groups %d · print_options %d · settings %d · ads %d · categories %d · platforms %d'
          % (os.path.getsize(OUT), len(out['products']), len(out['groups']), len(out['print_options']),
             len(out['settings']), len(out['ads']), len(out['categories']), len(out['platforms'])))


if __name__ == '__main__':
    main()
