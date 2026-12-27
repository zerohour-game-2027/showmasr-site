# -*- coding: utf-8 -*-
"""قسم «آراء عملائنا» — تقييمات صفحة فيسبوك الرسمية.

المصدر الوحيد: reviews/fb-reviews.json (بيتحدّث بالمراجعة الدورية للصفحة).
مفيش أرقام ولا نصوص مكتوبة في الكود — كل حاجة من الملف.

الاستخدام:
  python3 tools/fb_reviews.py          # يحدّث القسم في product.html و index.html من الملف
  from fb_reviews import section_html  # seo/build.py بياخد منه الماركب لصفحات /p/
"""
import io
import json
import os

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(SITE, 'reviews', 'fb-reviews.json')
PRODUCT_TPL = os.path.join(SITE, 'product.html')
HOME = os.path.join(SITE, 'index.html')
MARK_A, MARK_B = '<!--smrev:start-->', '<!--smrev:end-->'

MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
          'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']

FB_ICON = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 12a10 10 0 1 0-11.6 9.9v-7h-2.5V12h2.5V9.8'
           'c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.4h-1.2c-1.2 0-1.6.8-1.6 1.6V12h2.7l-.4 2.9h-2.3v7A10 10 0 0 0 22 12z"/></svg>')
THUMB = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10.6h2.4V21H7a2 2 0 0 1-2-2v-6.4a2 2 0 0 1 2-2z'
         'm4.2 0 3.1-6.3a1.6 1.6 0 0 1 2.9.7v3.6h3.1a2 2 0 0 1 2 2.4l-1.4 7A2 2 0 0 1 19 21h-7.8V10.6z"/></svg>')


def esc(s):
    return (str(s if s is not None else '')
            .replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
            .replace('"', '&quot;').replace("'", '&#39;'))


def load():
    with io.open(DATA, encoding='utf-8') as f:
        return json.load(f)


def date_label(iso):
    """2026-07-26 → 26 يوليو 2026"""
    try:
        y, m, d = str(iso).split('-')[:3]
        return '%d %s %s' % (int(d), MONTHS[int(m) - 1], y)
    except Exception:
        return str(iso or '')


def _item(r, home=False):
    name = str(r.get('name') or 'عميل').strip()
    initial = name[0] if name else 'ع'
    return ('<li class="smrev-item"><div class="smrev-top">'
            '<span class="smrev-av">%s</span>'
            '<div class="smrev-who"><b>%s</b><span>%s</span></div>'
            '<a class="smrev-fb" href="%s" target="_blank" rel="noopener nofollow">%s فيسبوك</a>'
            '</div>'
            '<div class="smrev-rec">%s يوصي بشومصر</div>'
            '<p>%s</p></li>'
            % (esc(initial), esc(name), esc(date_label(r.get('date'))),
               esc(URL), FB_ICON, THUMB, esc(r.get('text'))))


URL = ''
PCT = ''
COUNT = ''


def section_html(mode='product', limit=None, data=None):
    """mode='product' كارت واحد جوه الصفحة | mode='home' كاروسيل كروت الموقع."""
    global URL, PCT, COUNT
    d = data or load()
    URL = str(d.get('page') or 'https://www.facebook.com/Printa.ShowMasr')
    PCT = '%d%%' % int(d.get('recommend_pct') or 0)
    COUNT = str(int(d.get('review_count') or 0))
    items = [r for r in d.get('items') or [] if str(r.get('text') or '').strip()]
    if not items:
        return ''          # مفيش تقييمات: القسم مايظهرش خالص
    if mode == 'home':
        # الرئيسية: آراء مختارة أولًا، وبعدها نكمّل من الباقي لحد ١٠
        _home = [r for r in items if r.get('home')]
        _rest = [r for r in items if not r.get('home')]
        items = (_home + _rest)[:limit or 10]
    elif limit:
        items = items[:limit]

    head = ('<div class="smrev-head"><h3>آراء عملائنا على فيسبوك</h3>'
            '<a class="smrev-all" href="%s" target="_blank" rel="noopener nofollow">كل التقييمات</a></div>'
            % esc(URL))
    summ = ('<div class="smrev-sum"><b class="pct">%s</b>'
            '<div class="smrev-sumtxt"><span class="cnt">يوصّون بينا</span>'
            '<span class="src">%s %s تقييم على فيسبوك</span></div></div>'
            % (PCT, FB_ICON, COUNT))
    more = ('<a class="smrev-more" href="%s" target="_blank" rel="noopener nofollow">%s شوف كل التقييمات على فيسبوك</a>'
            % (esc(URL), FB_ICON))

    if mode == 'home':
        body = '<ul class="smrev-rail">%s</ul>' % ''.join(_item(r, True) for r in items)
        return ('<section class="smrev smrev-plain" id="smrev">%s%s%s%s</section>'
                % (head, summ, body, more))
    body = '<ul class="smrev-list">%s</ul>' % ''.join(_item(r) for r in items)
    return '<section class="smrev" id="smrev">%s%s%s%s</section>' % (head, summ, body, more)


def _put_marked(path, payload, insert_before=None):
    t = io.open(path, encoding='utf-8').read()
    i, j = t.find(MARK_A), t.find(MARK_B)
    if i >= 0 and j > i:
        t = t[:i + len(MARK_A)] + payload + t[j:]
    elif insert_before and insert_before in t:
        t = t.replace(insert_before, MARK_A + payload + MARK_B + insert_before, 1)
    else:
        print('fb_reviews: marker missing in %s' % os.path.basename(path))
        return False
    io.open(path, 'w', encoding='utf-8').write(t)
    return True


def refresh():
    prod = section_html('product', 3)
    home = section_html('home', 10)
    a = _put_marked(PRODUCT_TPL, prod)
    b = _put_marked(HOME, home, insert_before='</main>')
    print('fb_reviews: product.html %s · index.html %s' % ('ok' if a else 'skip', 'ok' if b else 'skip'))
    return a and b


if __name__ == '__main__':
    refresh()
