#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""بيانات منظمة موحّدة للنشاط (LocalBusiness) على كل صفحات الموقع المفهرسة.

مصدر الأرقام: صفحة «تواصل معنا» على الموقع نفسه (الاسم/العنوان/التليفونين/الإيميل/المواعيد)،
والإحداثيات من قائمة النشاط على خرائط جوجل (نفس لينك sameAs اللي على الموقع).
priceRange مش موجود على الموقع ولا في القائمة → مبيتحطش (ممنوع اختراع رقم).

الاستخدام: python3 tools/localseo.py   (بيتنادى آخر seo/build.py)
"""
import io, json, os, re, sys

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARK = 'https://showmasr.com/#business'

BIZ = {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "ProfessionalService"],
    "@id": MARK,
    "name": "شومصر",
    "alternateName": ["ShowMasr", "ShowMasr for printing"],
    "url": "https://showmasr.com",
    "logo": "https://showmasr.com/icon-512.png",
    "image": "https://showmasr.com/og-image.jpg",
    "description": "مطابع وتغليف وطباعة ودعاية في شبرا الخيمة — بوكسات وشنط وأكياس تغليف، كروت واستيكرات وفلايرات، ومواد دعاية.",
    "telephone": "+201270203871",
    "email": "support@showmasr.com",
    "currenciesAccepted": "EGP",
    "paymentAccepted": "Cash, InstaPay, Vodafone Cash",
    "address": {
        "@type": "PostalAddress",
        "streetAddress": "بجوار دائري أم بيومي، ١ شارع محمد فريد، متفرع من شارع أحمد عرابي، أعلى حلواني كرنفال، الدور الثاني",
        "addressLocality": "شبرا الخيمة",
        "addressRegion": "القليوبية",
        "postalCode": "13766",
        "addressCountry": "EG",
    },
    "geo": {"@type": "GeoCoordinates", "latitude": 30.1471225, "longitude": 31.250992},
    "hasMap": "https://share.google/EcyxUO2w2sXqye2iA",
    "openingHoursSpecification": [{
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"],
        "opens": "09:00", "closes": "18:00",
    }],
    "contactPoint": [
        {"@type": "ContactPoint", "telephone": "+201287777379", "contactType": "customer service",
         "areaServed": "EG", "availableLanguage": ["ar", "en"]},
        {"@type": "ContactPoint", "telephone": "+201270203871", "contactType": "sales",
         "contactOption": "TollFree", "areaServed": "EG", "availableLanguage": ["ar", "en"]},
    ],
    "areaServed": [
        {"@type": "AdministrativeArea", "name": "القليوبية"},
        {"@type": "AdministrativeArea", "name": "القاهرة"},
        {"@type": "AdministrativeArea", "name": "الجيزة"},
        {"@type": "City", "name": "شبرا الخيمة"},
    ],
    "sameAs": [
        "https://www.facebook.com/Printa.ShowMasr",
        "https://www.instagram.com/printa.showmasr/",
        "https://www.tiktok.com/@printa.showmasr",
        "https://www.youtube.com/@showmasr",
        "https://share.google/EcyxUO2w2sXqye2iA",
    ],
}

# الصفحات المفهرسة اللي لازم يبقى فيها البلوك (noindex مستثنى)
TARGETS = ['index.html', 'contact.html', 'support.html', 'groups.html', 'privacy.html',
           'terms.html', 'download.html', 'about.html']
GLOB_DIRS = ['cat', 'c', 'p', 'blog']


def block():
    return '<script type="application/ld+json">' + json.dumps(BIZ, ensure_ascii=False, separators=(',', ':')) + '</script>'


def strip_old(html):
    """يشيل أي بلوك LocalBusiness قديم (اللي فيه @id بتاعنا) عشان مايتكررش."""
    out = html
    for m in list(re.finditer(r'<script type="application/ld\+json">(.*?)</script>', out, re.S)):
        try:
            d = json.loads(m.group(1))
        except Exception:
            continue
        s = json.dumps(d)
        if MARK in s:
            out = out.replace(m.group(0), '')
    return out


def apply_one(path):
    html = io.open(path, encoding='utf-8').read()
    if 'name="robots"' in html and 'noindex' in html:
        return 0
    new = strip_old(html)
    if '</head>' not in new:
        return 0
    new = new.replace('</head>', block() + '</head>', 1)
    if new != html:
        io.open(path, 'w', encoding='utf-8').write(new)
        return 1
    return 0


def main():
    n = 0
    files = []
    for f in TARGETS:
        p = os.path.join(SITE, f)
        if os.path.exists(p):
            files.append(p)
    for d in GLOB_DIRS:
        dd = os.path.join(SITE, d)
        if not os.path.isdir(dd):
            continue
        for f in sorted(os.listdir(dd)):
            if f.endswith('.html') and f != 'template.html':
                files.append(os.path.join(dd, f))
    for p in files:
        n += apply_one(p)
    print('localseo: %d/%d pages updated' % (n, len(files)))
    return n


if __name__ == '__main__':
    sys.exit(0 if main() >= 0 else 1)
