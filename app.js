/* 2026-12-26: liveSess was scoped inside the notification IIFE, so count() in the support-badge IIFE threw ReferenceError (app.js:1191). Global fallback: */
async function liveSess(){
  try{ if(window.AUTH&&window.AUTH.ensure){ var x=await window.AUTH.ensure(); if(x&&x.access_token) return x; } }catch(e){}
  try{ return (window.AUTH&&window.AUTH.sess)?window.AUTH.sess():null; }catch(e){ return null; }
}
/* 2026-12-27: صور خفيفة — كل صورة ليها نسخة WebP مولّدة (-w400/-w900) وبترجع للأصل لو النسخة مش موجودة */
const OPTIMG=(u,w)=>{ if(!u||typeof u!=='string') return u; if(/^data:/i.test(u)||/\.svg($|\?)/i.test(u)||/\.webp($|\?)/i.test(u)) return u; if(/\/m\/img\//i.test(u)) return u; return u.replace(/\.(jpe?g|png)(\?.*)?$/i,'-w'+(w||400)+'.webp$2'); };
const OPTATTR=(u)=>' data-o="'+esc(u||'')+'" onerror="smImgErr(this)"';
window.smImgErr=function(el){ try{ var o=el&&el.dataset&&el.dataset.o; if(o&&el.getAttribute('src')!==o){ el.onerror=null; el.src=o; return; } if(window.smAdErr) smAdErr(el); }catch(e){} };
const SB_URL='https://lxurfcqzxcszkodlatls.supabase.co';
const SB_KEY='sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
/* 2026-12-29: المنتج/القسم المخفي ما يفضلش متاح على رابطه المباشر.
   صفحات /p/ و/c/ بتتقدم من الـWorker وممكن تكون متخزنة، فبنسأل السيرفر عن الصف:
   لو مش راجع (مخفي أو محذوف) بنستبدل المحتوى برسالة عربية + noindex.
   ملاحظة: الحالة HTTP بتفضل 200 لأن الرد جاي من الـWorker — الـ404 الحقيقي محتاج تعديل هناك. */
(function(){
  try{
    var mp=location.pathname.match(/^\/p\/([^\/]+?)(?:\.html)?$/);
    var mg=location.pathname.match(/^\/c\/([^\/]+?)(?:\.html)?$/);
    var id=mp?decodeURIComponent(mp[1]):(mg?decodeURIComponent(mg[1]):null);
    if(!id) return;
    var url=mp?('/rest/v1/products?select=id&id=eq.'+encodeURIComponent(id))
              :('/rest/v1/product_groups?select=id&id=eq.'+encodeURIComponent(id));
    function hide(){
      try{
        var m=document.createElement('meta'); m.name='robots'; m.content='noindex,follow'; document.head.appendChild(m);
        var c=document.querySelector('link[rel=canonical]'); if(c) c.remove();
        document.title='مش متاح حاليًا — شومصر';
        var main=document.querySelector('main')||document.body;
        main.innerHTML='<div style="max-width:560px;margin:48px auto;text-align:center;padding:24px">'
          +'<div style="font-size:42px;line-height:1">🔒</div>'
          +'<h1 style="font-size:20px;margin:12px 0 8px">'+(mp?'المنتج ده مش متاح حاليًا':'القسم ده مش متاح حاليًا')+'</h1>'
          +'<p style="font-size:13.5px;color:#8A7E74;line-height:1.9">ممكن يكون اتشال أو بيتم تحديثه. تقدر تتصفح باقي المنتجات من الأقسام.</p>'
          +'<a href="/groups.html" style="display:inline-block;margin-top:14px;background:#F26522;color:#fff;border-radius:12px;padding:11px 18px;text-decoration:none;font-weight:900">شوف الأقسام</a></div>';
      }catch(e){}
    }
    fetch(SB_URL+url,{headers:{'apikey':SB_KEY,'Authorization':'Bearer '+SB_KEY}})
      .then(function(r){ return r.ok?r.json():null; })
      .then(function(rows){ if(Array.isArray(rows)&&rows.length===0) hide(); })
      .catch(function(){});
  }catch(e){}
})();
/* عميل Supabase واحد للصفحة كلها — أكتر من عميل بيدّي تحذير
   Multiple GoTrueClient instances وسلوك جلسة مش متسق.
   لازم يتعرّف في السكوب العام: window.SM بيتكتب تحت وبيشاور عليه. */
var _sbClient=null;
function sbClient(){
  if(_sbClient) return _sbClient;
  if(!window.supabase) return null;
  _sbClient=supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  return _sbClient;
}
var WA='201270203871';
/* 2026-12-27: الفئات بقت من الداتا (categories.visible=true) — أي فئة جديدة تظهر في
   الـnav ولها صفحة /cat/<slug>.html من غير أي بناء يدوي.
   2026-12-30: الافتراضي ده بقى مجرد رسم أولي لحد ما الداتا توصل (مللي ثانية)،
   والقايمة بتتبدل بالكامل باللي في الداتابيز. ممنوع يفضل فيه اسم فئة اتمسحت —
   «الدعاية» فضلت في الشريط بعد ما اتمسحت من اللوحة لأن الدالة كانت بتضيف بس. */
const CATS_DEF=[['تغليف','التغليف'],['طباعة','الطباعة']];
const CATS=CATS_DEF.map(function(x){return x.slice();});
/* كل قسم ليه صفحة ثابتة /cat/<slug>.html — مفيش روابط بباراميتر عشان الـcanonical */
const CAT_SLUG={'تغليف':'packaging','طباعة':'printing','دعاية':'ads'};
function catSlug(name,nameEn){
  name=String(name||'').trim();
  if(CAT_SLUG[name]) return CAT_SLUG[name];
  var base=String(nameEn||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  if(!base){ var h=5381; for(var i=0;i<name.length;i++){ h=((h*33)^name.charCodeAt(i))>>>0; } base='cat-'+h.toString(16).slice(0,8); }
  return base.slice(0,48);
}
function catLabel(name){
  var k=String(name||'').trim();
  var hit=CATS_DEF.filter(function(x){return x[0]===k;})[0];
  return hit?hit[1]:('ال'+k.replace(/^ال/,''));
}
/* 2026-12-30: القايمة بتتبدل بالكامل من الداتا (مش بتتضاف عليها). أي فئة تتمسح من اللوحة
   تختفي من التنقل ومن كروت الرئيسية في نفس اللحظة، وأي فئة تتحوّل لـ hidden تختفي كمان. */
function applyCats(rows){
  if(!rows||!rows.length) return false;
  var seen={}, next=[], changed=false;
  rows.forEach(function(c){
    var n=String(c.name||c.id||'').trim(); if(!n) return;
    /* صفوف الفحص/التجربة مش بتظهر في الـnav: بادئة «QA » المحجوزة */
    if(/^qa /i.test(n)) return;
    if(seen[n]) return; seen[n]=1;
    if(c.image_url && CAT_IMG[n]!==String(img(c.image_url))){ CAT_IMG[n]=String(img(c.image_url)); _catImgDirty=true; }
    next.push([n,catLabel(n)]);
  });
  if(!next.length) return false;
  Object.keys(CAT_IMG).forEach(function(n){ if(!seen[n]) delete CAT_IMG[n]; });
  if(next.length!==CATS.length){ changed=true; }
  else{ for(var i=0;i<next.length;i++){ if(CATS[i][0]!==next[i][0]){ changed=true; break; } } }
  CATS.length=0; next.forEach(function(x){ CATS.push(x); });
  return changed;
}
/* كاش آخر قايمة شافها الجهاز (١٠ دقايق بس) — للرسم الأول قبل ما الداتا توصل.
   الكاش الأقدم بيتجاهل عشان فئة اتمسحت ما ترجعش من كاش قديم. */
function applyCachedCats(){
  try{
    var cc=JSON.parse(localStorage.getItem('sm_cats')||'null');
    if(!cc||!cc.v||!cc.v.length) return false;
    if(!cc.t||(Date.now()-Number(cc.t))>600000) return false;
    return applyCats(cc.v);
  }catch(e){ return false; }
}
var _navSig='';
function navSig(){ return CATS.map(function(c){return c[0];}).join('|'); }
function redrawNav(){
  try{ var hd=document.getElementById('hd'); if(hd){ hd.innerHTML=header(window.__HDPAGE||''); _navSig=navSig(); } }catch(e){}
  try{ var ft=document.getElementById('ft'); if(ft) ft.innerHTML=footer(); }catch(e){}
}
/* 2026-12-30: الشريط بيتعاد رسمه لو حد رسمه بقايمة قديمة بعد ما الداتا وصلت (الصفحة بترسم
   الهيدر مرة في السكربت بتاعها، وأي حاجة بتحصل بعدها كانت بتسيب الشريط على الفئات القديمة،
   فالفئة الجديدة مكانت بتظهر غير بعد refresh). */
function ensureNav(){ try{ if(navSig()!==_navSig) redrawNav(); }catch(e){} }
/* وعد بيتحل لما الفئات (وصورها) توصل — الصفحة الرئيسية بتستناه قبل ما ترسم كروت الأقسام
   عشان صورة الفئة تظهر من أول رسم مش بعد إعادة رسم */
var _catsReadyResolve=function(){};
window.__catsReady=new Promise(function(r){ _catsReadyResolve=r; });
/* لينك أي فئة في التنقل لازم يبقى له ملف /cat/<slug>.html مولّد.
   cats.json بيتكتب وقت البناء، فأي فئة لسه مالهاش صفحة مش بتدخل التنقل (مفيش لينك ميت). */
function filterCats(rows){
  /* 2026-12-29: مفيش فلترة على cats.json — /cat/<slug> بقى بيترسم لحظيًا من الداتابيز،
     فأي فئة جديدة من اللوحة بتظهر في التنقل من غير بناء ومن غير لينك ميت. */
  return Promise.resolve(rows||[]);
}
/* 2026-12-29: كانت الفئات بتتحمّل ساعتها بالظبط وقت قراءة السكربت، قبل ما ثوابت الملف
   (_CATKEY / CAT_IMG) تتعرف — فالطلب كان بيرمي استثناء بصمت والشريط يفضل ثابت على ٣ فئات.
   الحل: نشغّلها بعد ما السكربت كله يخلص (أو بعد DOMContentLoaded). */
function loadCats(){
  try{
    if(applyCachedCats()) redrawNav();
    apiCat('categories?select=id,name,name_en,image_url,visible,sort&visible=eq.true&order=sort.asc')
      .then(function(rows){ return rows||[]; })
      .then(function(rows){ return filterCats(rows||[]); })
      .then(function(rows){
        if(!rows||!rows.length) return;
        try{ localStorage.setItem('sm_cats',JSON.stringify({t:Date.now(),v:rows})); }catch(e){}
        var changed=applyCats(rows);
        if(changed||_catImgDirty){ _catImgDirty=false; redrawNav(); }
        /* 2026-12-30: شبكة أمان — لو حد رسم الهيدر تاني بعدنا بقايمة قديمة، نصلّحه في نفس التحميل */
        setTimeout(ensureNav,400); setTimeout(ensureNav,1200); setTimeout(ensureNav,2500);
        try{ _catsReadyResolve(); }catch(e){}
      },function(){ try{ _catsReadyResolve(); }catch(e){} });
  }catch(e){ try{ _catsReadyResolve(); }catch(_e){} }
}
try{
  if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded',loadCats); } else { setTimeout(loadCats,0); }
  setTimeout(loadCats,1200); /* شبكة أمان: لو DOMContentLoaded اتأخر أو الحدث فات */
  window.addEventListener('load', function(){ setTimeout(ensureNav,0); });
}catch(e){ setTimeout(loadCats,0); }
function catHref(cat){ var sl=CAT_SLUG[cat]; return '/cat/'+encodeURIComponent(sl||cat); }
const IMG_BASE='https://showmasr.com/img/';
/* تسجيل الـservice worker: بيخلي المتصفح يتحقق من الصور والصفحات من الشبكة كل مرة (no-cache)
   فالصورة الجديدة تظهر على طول والرابط يفضل ثابت. لو المتصفح مش مدعوم بنكمل عادي. */
try{ if('serviceWorker' in navigator){ window.addEventListener('load', function(){
  /* 2026-12-28: بنسجّل الـworker وبنجبره يتحقق من نسخة جديدة على طول — عشان الأجهزة اللي
     عندها النسخة القديمة اللي بتكاش الصفحات تسيبها في أول زيارة بعد النشر */
  navigator.serviceWorker.register('/sw.js', {scope:'/', updateViaCache:'none'}).then(function(r){ try{ r.update().catch(function(){}); }catch(e){} }).catch(function(){});
  try{ navigator.serviceWorker.getRegistrations().then(function(rs){ (rs||[]).forEach(function(r){ try{ r.update().catch(function(){}); }catch(e){} }); }).catch(function(){}); }catch(e){}
}); } }catch(e){}
/* لو صورة في /img/ مش موجودة (منتج جديد اترفع على سوبابيز) نرجع نجيبها من سوبابيز مرة واحدة */
/* 2026-12-27: مفيش أي احتياطي صور من سوبابيز — الصور كلها من الموقع */

const COVER_BASE=IMG_BASE;
/* الأقسام اللي ليها صورة مرفوعة فعلاً على التخزين (الباقي بياخد التدرج والأيقونة من غير request) */
/* صورة الفئة المرفوعة من تطبيق الإدارة (categories.image_url) — كانت مش بتتقرأ خالص */
const CAT_IMG={};
var _catImgDirty=false;
const COVERS={'g-box':1,'g-bags':1,'g-couche':1,'g-cards':1,'g-sticker':1,'g-zipper':1,'g-brochure':1};
const ICON='<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z"/><path d="M4 8.5 12 13l8-4.5M12 13v7"/></svg>';
const WAI='<svg class="wa-i" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.02c-.24.68-1.4 1.3-1.93 1.35-.53.06-1.02.24-3.44-.72-2.9-1.14-4.72-4.14-4.86-4.33-.14-.19-1.15-1.53-1.15-2.92 0-1.39.73-2.07 1-2.36.26-.29.57-.36.76-.36l.55.01c.18.01.41-.07.64.49.24.58.81 2 .88 2.14.07.14.12.31.02.5-.09.19-.14.31-.28.48l-.42.49c-.14.14-.29.29-.13.57.16.29.72 1.19 1.55 1.93 1.06.95 1.96 1.24 2.24 1.38.28.14.44.12.6-.07.17-.19.7-.81.88-1.09.19-.28.38-.23.64-.14.26.09 1.65.78 1.93.92.28.14.47.21.54.33.07.11.07.66-.17 1.34z"/></svg>';

/* ---- contact + social config: put a URL here and its icon appears everywhere, no other code change ---- */
var WA_DISP='01270203871';
var HOT_TEL='01287777379';
var HOT_TEL_HREF='tel:+201287777379';
const MAIL='support@showmasr.com';
var WA_LINK='https://wa.me/'+WA;
/* the platform row is exactly these four, in this order */
const SOCIAL_ORDER=['facebook','instagram','tiktok','youtube'];
const SOCIAL={
  facebook:'https://www.facebook.com/Printa.ShowMasr',
  instagram:'https://www.instagram.com/printa.showmasr/',
  tiktok:'https://www.tiktok.com/@printa.showmasr',
  youtube:'https://www.youtube.com/@showmasr'
};
const SOCIAL_NAMES={whatsapp:'واتساب',facebook:'فيسبوك',instagram:'إنستجرام',tiktok:'تيك توك',youtube:'يوتيوب',maps:'خريطة المكان'};
/* صفحة النشاط على جوجل (نفس القائمة اللي عليها 4.9 من 37 مراجعة) — نص ظاهر بس، مش بيانات منظمة */
var G_REVIEWS='https://www.google.com/maps?cid=9884616283902939583';
var G_REVIEWS_AR='★ 4.9 من 37 مراجعة على جوجل';
var G_REVIEWS_EN='★ 4.9 from 37 Google reviews';
var G_REVIEWS_FR='★ 4,9 sur 37 avis Google';
var G_REVIEWS_DE='★ 4,9 aus 37 Google-Rezensionen';
const SI={
  whatsapp:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.02c-.24.68-1.4 1.3-1.93 1.35-.53.06-1.02.24-3.44-.72-2.9-1.14-4.72-4.14-4.86-4.33-.14-.19-1.15-1.53-1.15-2.92 0-1.39.73-2.07 1-2.36.26-.29.57-.36.76-.36l.55.01c.18.01.41-.07.64.49.24.58.81 2 .88 2.14.07.14.12.31.02.5-.09.19-.14.31-.28.48l-.42.49c-.14.14-.29.29-.13.57.16.29.72 1.19 1.55 1.93 1.06.95 1.96 1.24 2.24 1.38.28.14.44.12.6-.07.17-.19.7-.81.88-1.09.19-.28.38-.23.64-.14.26.09 1.65.78 1.93.92.28.14.47.21.54.33.07.11.07.66-.17 1.34z"/></svg>',
  facebook:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.6 21v-8.1h2.7l.4-3.1h-3.1V7.9c0-.9.25-1.5 1.55-1.5h1.65V3.6c-.3 0-1.3-.1-2.45-.1-2.45 0-4.1 1.5-4.1 4.2v2.1H7.5v3.1h2.75V21h3.35z"/></svg>',
  instagram:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><rect x="3.6" y="3.6" width="16.8" height="16.8" rx="5"/><circle cx="12" cy="12" r="3.9"/><circle cx="17.1" cy="6.9" r="1.2" fill="currentColor" stroke="none"/></svg>',
  tiktok:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 3h-2.9v11.3a2.5 2.5 0 1 1-2-2.45V8.9a5.5 5.5 0 1 0 5 5.47V8.6a5.3 5.3 0 0 0 3.2 1.05V6.7a3.4 3.4 0 0 1-3.3-3.7z"/></svg>',
  youtube:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15.2V8.8l5.2 3.2-5.2 3.2z"/></svg>',
  maps:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2a6.5 6.5 0 0 0-6.5 6.5c0 4.6 5.4 11 6.1 11.8.2.25.6.25.8 0 .7-.8 6.1-7.2 6.1-11.8A6.5 6.5 0 0 0 12 2.2zm0 9a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2z"/></svg>'
};
function socialRow(){
  return '<div class="soc">'+SOCIAL_ORDER.filter(function(k){return !!SOCIAL[k];}).map(function(k){
    return '<a href="'+SOCIAL[k]+'" aria-label="'+SOCIAL_NAMES[k]+'" title="'+SOCIAL_NAMES[k]+'">'+SI[k]+'</a>';
  }).join('')+'</div>';
}
/* 2026-12-29: api بقت تقبل method/body — قبل كده كانت بتتجاهل أي خيارات، فالنداءات اللي
   بتبعت POST (زي sm_track_order) كانت بتروح GET على مسار غلط وترجع 404، والنص كان بيرجع
   لأسعار السلة المحلية. */
/* 2026-12-29 (طلب المالك ٧ ديسمبر): رسالة واحدة لأي فشل شبكة في الموقع كله */
const NET_ERR='يوجد خطأ في الشبكة 😔 — تحقق من اتصالك بالإنترنت وحاول تاني';
window.SM_NET_ERR=NET_ERR;
function isNetErr(e){ return /Failed to fetch|NetworkError|Load failed|ERR_NETWORK|fetch failed/i.test(String((e&&e.message)||e||'')); }
async function api(path,opts){
  opts=opts||{};
  const _p=String(path||'').replace(/^\/rest\/v1\//,'');
  const _h={apikey:SB_KEY,Authorization:'Bearer '+SB_KEY};
  if(opts.body!=null) _h['Content-Type']='application/json';
  if(opts.headers) Object.assign(_h,opts.headers);
  let r;
  try{ r=await fetch(SB_URL+'/rest/v1/'+_p,{cache:'no-store',method:opts.method||'GET',headers:_h,body:opts.body}); }
  catch(e){ throw new Error(NET_ERR); }
  if(!r.ok) throw new Error('HTTP '+r.status); return r.json();
}
/* 2026-12-29: دالة واحدة لرابط أي صورة في الموقع كله.
   - رابط كامل http(s) → زي ما هو
   - مسار /m/ أو m/ (الـKV الجديد) → https://showmasr.com/m/...
   - أي مسار قديم (products/… أو /img/…) → https://showmasr.com/img/…
   - روابط سوبابيز القديمة بتتحوّل لمسارات الموقع
   - مفيش نسخ -w400 لمسارات /m/img/ (شوف OPTIMG) */
const SITE_ORIGIN='https://showmasr.com';
function imgUrl(u){
  if(u==null) return null;
  u=String(u).trim(); if(!u) return null;
  if(/^data:/i.test(u)) return u;
  /* 2026-12-29: تطبيق الإدارة بيحفظ مسار الـKV مضاف عليه img/ (img/m/img/…) —
     بنصلّحه هنا كمان مش في الداتابيز، فالصورة ترجع ٢٠٠ */
  u=u.replace(/\/img\/m\/img\//gi,'/m/img/').replace(/\/img\/m\//gi,'/m/');
  var _leg=u.match(/^https?:\/\/[^\/]+\/storage\/v1\/object\/(?:public\/)?(.+)$/i);
  if(_leg){ u=_leg[1]; var _sg=u.split('/'); if(_sg.length>1&&_sg[0]!=='m'&&_sg[0]!=='img'){ u=_sg.slice(1).join('/'); } }
  else if(/^https?:/i.test(u)) return u;
  u=u.replace(/^\/+/,'');
  if(/^m\//.test(u)||/^img\//.test(u)) return SITE_ORIGIN+'/'+u;
  return SITE_ORIGIN+'/img/'+u;
}
const img=imgUrl;
/* 2026-12-27: اتشال الاحتياطي اللي كان بيجيب صورة المنتج من سوبابيز لو مسار الموقع فشل.
   الصور كلها من الموقع، وسوبابيز بقت للبيانات بس. */
const GROUP_COVERS={};
const setCovers=(gs)=>{ try{ (gs||[]).forEach(function(x){ if(x&&x.id&&x.image_url) GROUP_COVERS[x.id]=img(x.image_url); }); }catch(e){} };
const cover=(g)=>{ var _u; if(g&&typeof g==='object'){ if(g.image_url) _u=img(g.image_url); else { g=g.id; _u=GROUP_COVERS[g]||(COVERS[g]? (COVER_BASE+g+'.jpg') : null); } } else { _u=GROUP_COVERS[g]||(COVERS[g]? (COVER_BASE+g+'.jpg') : null); } return OPTIMG(_u,400); };
const money=(n)=>(Math.round(Number(n||0)*100)/100).toLocaleString('en-US');
/* اللغة الحالية + تنسيق تواريخ/أرقام بأرقام لاتينية دايمًا (مش عربية-هندية) */
const curLang=()=>{ try{ return localStorage.getItem('sm_lang')||'ar'; }catch(e){ return 'ar'; } };
const dtLocale=()=>{ const l=curLang(); return l==='ar'?'ar-EG-u-nu-latn':(l==='fr'?'fr-FR':(l==='de'?'de-DE':'en-GB')); };
const dtFull=(ts)=>{ try{ return new Date(ts).toLocaleString(dtLocale(),{hour12:false}); }catch(e){ return ''; } };
const dtDate=(ts)=>{ try{ return new Date(ts).toLocaleDateString(dtLocale(),{day:'2-digit',month:'2-digit',year:'numeric'}); }catch(e){ return ''; } };
function priceOf(p){
  let v=null;
  (p.product_materials||[]).filter(m=>m.active!==false).forEach(m=>{
    const pr=m.prices||{}; Object.keys(pr).forEach(k=>{const n=Number(pr[k]); if(isFinite(n)&&n>0&&(v===null||n<v)) v=n;});
  });
  if(v===null) v=Number(p.base)||0; return v;
}
function perOf(p){ var n=Number(p&&p.per); return (isFinite(n)&&n>0)?n:1; }
/* منتج من غير سعر = مقاس مخصوص بيتحدد بعرض سعر، مش صفر */
function hasPrice(p){ return Number(priceOf(p))>0; }
/* السعر بيتكتب «price ج.م / per وحدة» — يعني 290 ج.م / 100 كارت */
function unitLabel(p){ var per=perOf(p), u=(p&&p.qty_unit)||'قطعة'; return per>1?(money(per)+' '+u):u; }
/* إجمالي البند = price × الكمية ÷ per */
/* 2026-12-27: شرائح الأسعار — الشريحة معناها «الكمية دي بسعر إجمالي ده» {q:500,t:850} */
function tiersNorm(list){
  if(!Array.isArray(list)) return [];
  return list.map(function(x){
    if(!x||typeof x!=='object') return null;
    var q=Number(x.q!=null?x.q:(x.min_qty!=null?x.min_qty:(x.qty!=null?x.qty:x.min)));
    var t=Number(x.t!=null?x.t:(x.price!=null?x.price:x.unit_price));
    return (q>0&&t>0)?{q:q,t:t}:null;
  }).filter(Boolean).sort(function(a,b){ return a.q-b.q; });
}
/* إجمالي بند بالشرائح: كل شريحة سعرها إجمالي للكمية بتاعتها (100=290 · 500=850 · 1000=1350).
   بنفكّ الكمية من أكبر شريحة لتحت (سعر الشريحة × عدد الشرائح)، وأي باقي أصغر من أصغر شريحة بالسعر المفرد.
   1500 = 1000 + 500 = 1350 + 850 = 2200 · 2000 = 2×1000 = 2700 */
function tierTotal(price,per,qty,tiers){
  var q=Math.round(Number(qty)||0), pz=Number(per)>0?Number(per):1, base=Number(price)||0;
  var list=tiersNorm(tiers);
  if(!list.length||q<=0) return lotTotal(base,pz,q);
  var t=tierFor(q,list);
  if(t) return Math.round((q/t.q*t.t)*100)/100;
  return Math.round(lotTotal(base,pz,q)*100)/100;
}
/* الشريحة اللي الكمية وصلتلها (أو null) */
function tierHit(qty,tiers){
  var q=Number(qty)||0, list=tiersNorm(tiers), t=null;
  for(var i=0;i<list.length;i++){ if(q>=list[i].q) t=list[i]; }
  return t;
}
/* 2026-12-30 (قاعدة محمود ١٠:١٧م): الشرائح اختيارات مش عتبات — كل شريحة خطوتها = كميتها،
   وسعرها إجمالي لخطوتها. السعر = (الكمية ÷ خطوة الشريحة) × سعر الشريحة،
   ومفيش أي تفكيك على أكتر من شريحة.
   الشريحة المناسبة للكمية = أكبر شريحة بتقسم الكمية بالظبط (900 → شريحة 100 = ٩×290 = 2610 ·
   1500 → شريحة 500 = ٣×850 = 2550 · 3000 → شريحة 1000 = ٣×1350 = 4050). */
function tierFor(qty,tiers){
  var q=Math.round(Number(qty)||0), list=tiersNorm(tiers), best=null;
  if(q<=0) return null;
  for(var i=0;i<list.length;i++){ if(q>=list[i].q && q%list[i].q===0) best=list[i]; }
  return best;
}
/* إجمالي سطر في السلة.
   2026-12-28 (قاعدة محمود): العرض اللي العميل داخل منه هو اللي يحكم —
   السعر = (الكمية ÷ خطوة العرض) × سعر العرض. مفيش أي تفكيك أوتوماتيك على أكبر شريحة،
   ومفيش تحويل لعرض تاني. لو البند مالوش عرض محدد: السعر المفرد (نفس حساب ordertext). */
function lineTotalOf(l){
  if(!l) return 0;
  var q=Number(l.qty)||0, p=Number(l.price)||0, per=Number(l.per)>0?Number(l.per):1;
  /* 2026-12-30: الشريحة بتتحسب من شرائح المنتج الحالية ومن الكمية — مش من القيمة المخزّنة
     على السطر. سطر قديم أو بشريحة قديمة كان بيتسعّر بالطريقة القديمة (٥٠٠ كانت تطلع ١٤٥٠). */
  var _t=(Array.isArray(l.tiers)&&l.tiers.length)?tierFor(q,l.tiers):null;
  if(_t) return Math.round((q/_t.q*_t.t)*100)/100;
  var tq=Number(l.tier_q)||0, tt=Number(l.tier_t)||0;
  if(tq>0&&tt>0&&q>0) return Math.round((q/tq*tt)*100)/100;
  return lotTotal(p,per,q);
}
function lotTotal(price,per,qty){ var pt=Number(price)||0, pz=Number(per); if(!isFinite(pz)||pz<=0) pz=1; return pt*(Number(qty)||0)/pz; }
function bdi(s){ return String(s==null?'':s).replace(/(\d+(?:\.\d+)?(?:\s*×\s*\d+(?:\.\d+)?)+)/g,'<bdi dir="ltr">$1</bdi>'); }
function sizeSort(list){
  const arr=(list||[]).slice();
  if(arr.length&&arr.every(function(s){ return /\d/.test(s); })){
    arr.sort(function(a,b){
      const na=(String(a).match(/\d+(?:\.\d+)?/g)||[]).map(Number), nb=(String(b).match(/\d+(?:\.\d+)?/g)||[]).map(Number);
      for(let i=0;i<Math.max(na.length,nb.length);i++){ const x=na[i]||0, y=nb[i]||0; if(x!==y) return x-y; }
      return 0;
    });
  }
  return arr;
}
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function minsLine(p){
 var unit=p.qty_unit||'قطعة';var mn=Number(p.min_qty||1);var pr=Number(p.print_min||0);
 var mode=p.print_mode||(p.print_enabled?'plain_and_print':'plain_only');
 /* نفس القاعدة في كل اللغات: مين بيبدأ من كام، ومين مطبوع من كام */
 var kind,mv,pv;
 if(mode==='print_only'&&pr){ kind='print'; mv=Math.max(mn,pr); pv=''; }
 else if(mode==='plain_and_print'&&p.cat!=='طباعة'){ kind='plain'; mv=mn; pv=pr?String(pr):''; }
 else if(pr){ kind='print'; mv=pr; pv=''; }
 else { kind='base'; mv=mn; pv=''; }
 var L=langCode();
 if(L!=='ar'&&window.SM_I18N&&SM_I18N.minsTextParts){ try{ return SM_I18N.minsTextParts(kind,String(mv),pv,unit,L); }catch(e){} }
 var base='أقل كمية '+money(mn)+' '+unit;
 if(kind==='print') return 'مطبوع من '+money(mv)+' '+unit;
 if(kind==='plain'){ var t='سادة من '+money(mn)+' '+unit; if(pr) t+=' · مطبوع من '+money(pr); return t; }
 return base;
}

/* عدّ عربي مظبوط: 1 قسم واحد · 2 قسمان · 3-10 أقسام · 11+ قسمًا */
function arCount(n, kind){
 var k=Number(n)||0;
 var one=(kind==='group')?'قسم واحد':'منتج واحد';
 var two=(kind==='group')?'قسمان':'منتجين';
 var few=(kind==='group')?'أقسام':'منتجات';
 var many=(kind==='group')?'قسمًا':'منتجًا';
 if(k===1) return one;
 if(k===2) return two;
 if(k>=3&&k<=10) return money(k)+' '+few;
 return money(k)+' '+many;
}

/* عدد الألوان/الخامات + المنتجات المرفقة — عشان العميل يعرف إن المنتج له أكتر من شكل قبل ما يدوس */
function colorCount(p, all){
  const mats=((p&&p.product_materials)||[]).filter(m=>m&&m.active!==false&&m.name);
  let kids=0;
  try{ if(Array.isArray(all)&&all.length) kids=all.filter(x=>x&&x.parent_id&&x.parent_id===p.id).length; }catch(e){}
  return Math.max(mats.length, kids);
}
function swatchOf(name){
  const n=String(name||'');
  if(/أبيض|ابيض|white/i.test(n)) return '#f2f2f2';
  if(/أسود|اسود|black/i.test(n)) return '#141414';
  if(/بني|brown|كرافت|kraft/i.test(n)) return '#b08050';
  if(/أحمر|احمر|red/i.test(n)) return '#b3261e';
  if(/أزرق|ازرق|blue/i.test(n)) return '#1f4e79';
  if(/أخضر|اخضر|green/i.test(n)) return '#2e7d32';
  if(/ذهبي|gold/i.test(n)) return '#c9a227';
  if(/فضي|silver/i.test(n)) return '#c0c0c0';
  if(/كوشيه|كوشي|coated/i.test(n)) return '#efe6d8';
  return '#FF8A3D';
}
/* أيقونة ألوان صغيرة (دايرتين/تلاتة) — من غير أي كتابة */
function colorBadge(n, names){
  if(!n||n<2) return '';
  const list=(names&&names.length)?names.slice(0,3):[];
  let dots='';
  if(list.length){ dots=list.map(x=>`<i style="background:${swatchOf(x)}"></i>`).join(''); }
  else { dots='<i style="background:#b08050"></i><i style="background:#f2f2f2"></i>'; }
  const more=n>list.length&&list.length?'<i class="more">+</i>':'';
  return `<span class="clrdots">${dots}${more}</span>`;
}
function langCode(){ try{ return (window.SM_I18N&&SM_I18N.lang())||'ar'; }catch(e){ return 'ar'; } }
var OPT_TBL={'أبيض':{en:'White',fr:'Blanc',de:'Weiß'},'أسود':{en:'Black',fr:'Noir',de:'Schwarz'},'بني':{en:'Brown',fr:'Marron',de:'Braun'},'بيج':{en:'Beige',fr:'Beige',de:'Beige'},'أحمر':{en:'Red',fr:'Rouge',de:'Rot'},'أزرق':{en:'Blue',fr:'Bleu',de:'Blau'},'أخضر':{en:'Green',fr:'Vert',de:'Grün'},'أصفر':{en:'Yellow',fr:'Jaune',de:'Gelb'},'رمادي':{en:'Grey',fr:'Gris',de:'Grau'},'وردي':{en:'Pink',fr:'Rose',de:'Rosa'},'ذهبي':{en:'Gold',fr:'Or',de:'Gold'},'فضي':{en:'Silver',fr:'Argent',de:'Silber'},'كرافت':{en:'Kraft',fr:'Kraft',de:'Kraft'},'كوشيه':{en:'Couche',fr:'Couché',de:'Couche'},'زيبر':{en:'Zipper',fr:'Zip',de:'Reißverschluss'},'سادة':{en:'Plain',fr:'Uni',de:'Unbedruckt'}};
function optNorm(s){ return String(s==null?'':s).trim().replace(/[\u0623\u0625\u0622]/g,'\u0627').replace(/[\u064b-\u0652\u0640]/g,''); }
var OPT_NORM={}; for(var _ok in OPT_TBL){ OPT_NORM[optNorm(_ok)]=OPT_TBL[_ok]; }
function optLab(v){ var L=langCode(); if(L==='ar') return v; var t=OPT_NORM[optNorm(v)]||OPT_TBL[String(v==null?'':v).trim()]; return (t&&t[L])||v; }
function normGsm(s){ return String(s==null?'':s).replace(/\bgsm\b/gi,'g'); }
function pName(p){ const L=langCode(); if(L==='ar') return normGsm(p.name||''); return normGsm(p['name_'+L]||p.name||''); }
function gName(g){ if(!g) return ''; const L=langCode(); if(L==='ar') return normGsm(g.name||''); return normGsm(g['name_'+L]||g.name||''); }
function nAttrs(p){
  const f=(k)=>esc(normGsm(String(p[k]==null?'':p[k])));
  return `data-nar="${f('name')}" data-nen="${f('name_en')}" data-nfr="${f('name_fr')}" data-nde="${f('name_de')}"`;
}
function minsAttrs(p){
  const n=(v)=>{ const x=Number(v); return isFinite(x)?(String(x).replace(/\.0$/,'')):''; };
  const mn=p.min_qty||1, pr=p.print_min, u=esc(String(p.qty_unit||'قطعة'));
  const mode=p.print_mode||(p.print_enabled?'plain_and_print':'plain_only');
  if(mode==='print_only'&&pr) return `data-mins="print" data-mn="${n(Math.max(Number(mn)||0,Number(pr)||0))}" data-pr="" data-u="${u}"`;
  if(mode==='plain_and_print'&&p.cat!=='طباعة') return `data-mins="plain" data-mn="${n(mn)}" data-pr="${pr?n(pr):''}" data-u="${u}"`;
  if(pr) return `data-mins="print" data-mn="${n(pr)}" data-pr="" data-u="${u}"`;
  return `data-mins="base" data-mn="${n(mn)}" data-pr="" data-u="${u}"`;
}
function cur(){ try{ var l=(window.SM_I18N&&window.SM_I18N.lang&&window.SM_I18N.lang())||localStorage.getItem('sm_lang')||'ar'; return String(l).slice(0,2)==='ar'?'ج.م':'EGP'; }catch(e){ return 'ج.م'; } }
function card(p,_i,all){
  const u=img((p.images||[])[0])||cover(p.group_id);
  const cn=colorCount(p,all);
  const cnames=((p.product_materials)||[]).filter(m=>m&&m.active!==false&&m.name).map(m=>m.name);
  const badge=cn>1?colorBadge(cn,cnames):'';
  const _sz=((p.opt1)||[]).map(s=>String(s||"").trim()).filter(Boolean).join("|");
  return `<a class="p" data-pid="${esc(p.id)}" data-sizes="${esc(_sz)}" href="/p/${encodeURIComponent(p.id)}"><div class="im">${u?`<img src="${OPTIMG(u,400)}"${OPTATTR(u)} alt="${esc(p.name||"")}" width="640" height="360" loading="lazy" decoding="async">`:ICON}</div>
   ${badge?`<div class="clrrow">${badge}</div>`:''}
   <div class="bd"><div class="nm" data-notr="1" ${nAttrs(p)}>${bdi(pName(p))}</div>
    ${hasPrice(p)?`<div class="pr"><b>${money(priceOf(p))} ${cur()}</b><span>/ ${unitLabel(p)}</span></div>`:`<div class="pr"><b>حسب المقاس</b><span>— اطلب عرض سعر</span></div>`}
    <div class="mins" data-notr="1" ${minsAttrs(p)}>${minsLine(p)}</div></div></a>`;
}
/* ---- browsing bar under the main header ---- */
/* ---- category bar: dropdown menus, app icon, help + cart (Dec 15 2026) ---- */
const APPI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6.9" y="2.5" width="10.2" height="19" rx="2.9"/><path d="M12 7.2v6.4"/><path d="M9.2 10.8 12 13.6l2.8-2.8"/></svg>';
const HELPI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.7 9.3a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1.2.9-1.2 1.9"/><path d="M12 17.1v0" stroke-width="2.6" stroke-linecap="round"/></svg>';
const BELLI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8.5a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 14.5 18 8.5z"/><path d="M13.7 20a2 2 0 0 1-3.4 0"/></svg>';
const CARTI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2.6 3.8h2.2l3.1 10.9h9.6l2.3-7.6H6.4"/><circle cx="9.4" cy="19.2" r="1.5"/><circle cx="17.2" cy="19.2" r="1.5"/></svg>';
const GLBI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.2 9.2h17.6M3.2 14.8h17.6"/><path d="M12 3c2.4 2.4 3.6 5.4 3.6 9s-1.2 6.6-3.6 9c-2.4-2.4-3.6-5.4-3.6-9S9.6 5.4 12 3z"/></svg>';
/* رجوع من لينك استعادة كلمة السر: Supabase بيرجّع التوكن في الـhash — بنحوّله لصفحة كلمة سر جديدة */
(function(){
  try{
    var h=location.hash||'';
    if(h.indexOf('type=recovery')>-1&&h.indexOf('access_token=')>-1&&!/\/reset\.html/.test(location.pathname)){
      location.replace('/reset.html'+h);
    }
  }catch(e){}
})();
const MOONI='<svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.4 14.6A8.4 8.4 0 0 1 9.4 3.6a8.6 8.6 0 1 0 11 11z"/></svg>';
const SUNI='<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M4.6 12H2.4M21.6 12h-2.2M6.4 6.4 4.8 4.8M19.2 19.2l-1.6-1.6M17.6 6.4l1.6-1.6M4.8 19.2l1.6-1.6"/></svg>';
const CHV='<svg class="cn-ch" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

function catbar(active){
  const dd=CATS.map(function(c){
    const [key,label]=c;
    return `<div class="cn-it" data-cat="${esc(key)}">
      <a class="cn-a${active===key?' on':''}" href="${catHref(key)}" aria-haspopup="true" aria-expanded="false">${label}${CHV}</a>
      <div class="cn-pan" role="group" aria-label="${esc(label)}"><div class="cn-hold">بيتحمّل…</div></div></div>`;
  }).join('');
  return `<nav class="catbar" aria-label="شريط الأقسام"><div class="wrap cati">
    <a class="cn-app" href="/download.html" aria-label="حمّل التطبيق" title="حمّل تطبيق شومصر">${APPI}<span>حمّل التطبيق</span></a>
    <div class="cn-it" id="smLangWrap"><button type="button" class="cn-ic sm-ic" id="smLang" aria-haspopup="true" aria-expanded="false" aria-label="اللغة" title="اللغة">${GLBI}<span class="cn-t">${(function(){try{return String(localStorage.getItem('sm_lang')||'ar').slice(0,2).toUpperCase();}catch(e){return 'AR';}})()}</span></button>
      <div class="cn-pan langpan" role="menu" aria-label="اللغة">
        ${[['ar','العربية'],['en','English'],['fr','Français'],['de','Deutsch']].map(function(l){var cur='ar';try{cur=localStorage.getItem('sm_lang')||'ar';}catch(e){} return `<button type="button" role="menuitem" class="langit${cur===l[0]?' on':''}" onclick="SM.setLang('${l[0]}')"><span data-notr>${l[1]}</span></button>`;}).join('')}
      </div></div>
    <button type="button" class="cn-ic sm-ic" id="smTheme" aria-label="الوضع الليلي" title="الوضع الليلي" aria-pressed="false">${MOONI}${SUNI}<span class="cn-t">الليلي</span></button>

    <div class="cnav" id="smNav">
      <a class="cn-a${active==='home'?' on':''}" href="/">الرئيسية</a>${dd}
      <a class="cn-a" href="/track.html">تتبع الطلب</a>
      <a class="cn-a" href="/blog/">المدونة</a>
      <a class="cn-a" href="/ad-request.html" id="smAdNav">اطلب إعلان</a>
    </div>
    <div class="cend">
      <div class="cn-it" id="smHelp">
        <button type="button" class="cn-ic" aria-haspopup="true" aria-expanded="false" aria-label="المساعدة والدعم">${HELPI}<span class="cn-t">المساعدة</span></button>
        <div class="cn-pan cn-help" role="menu">
          <a role="menuitem" href="/support.html#faq"><b>أسئلة شائعة</b><i>أسئلة عن الطلبات والطباعة والتطبيق والخصوصية</i></a>
          <a role="menuitem" href="/support.html#chat"><b>تحدث مع الدعم</b><i>مشكلة، اقتراح، أو طلب</i></a>
        </div>
      </div>
      <div class="acc" id="smNotif" style="position:relative">
        <button type="button" class="cn-ic" id="smNotifBtn" aria-haspopup="true" aria-expanded="false" aria-controls="smNotifPanel" aria-label="الإشعارات">${BELLI}<b class="cn-badge" id="smNotifBadge" hidden></b></button>
        <div class="acc-menu" id="smNotifPanel" role="menu" style="width:330px;max-width:calc(100vw - 24px);padding:12px;max-height:60vh;overflow:auto"></div>
      </div>
      <a class="cn-cart" href="/cart.html" aria-label="سلة التسوق">${CARTI}<span>سلة التسوق</span><b class="cn-badge" hidden></b></a>
    </div>
  </div></nav>`;
}
const CAT_FALLBACK_GROUPS={'دعاية':['g-sticker','g-brochure','g-cards','g-cups','g-ticket']};
function catGroups(cat,groups,prods){
  var own=groups.filter(function(g){ return g.cat===cat && prods.some(function(p){ return p.group_id===g.id; }); });
  if(own.length) return own;
  var fb=CAT_FALLBACK_GROUPS[cat]||[];
  return fb.map(function(id){ return groups.filter(function(g){ return g.id===id; })[0]; })
           .filter(function(g){ return g && prods.some(function(p){ return p.group_id===g.id; }); });
}
function panelHTML(cat,groups,prods){
  /* الأقسام اللي ملهاش منتجات مبتظهرش خالص في التنقل — والدعاية بتتملي من أقسامها الفرعية */
  const gsAll=catGroups(cat,groups,prods); const gs=gsAll.filter(function(g){ return prods.some(function(p){ return p.group_id===g.id; }); });
  if(!gs.length) return '<div class="cn-hold">لا توجد أقسام في هذا القسم بعد.</div>';
  const secs=gs.map(function(g,i){
    const n=prods.filter(function(p){ return p.group_id===g.id; }).length;
    return `<a class="cn-sec${i===0?' sel':''}" href="/c/${encodeURIComponent(g.id)}" data-g="${esc(g.id)}"><b data-notr>${bdi(esc(gName(g)))}</b><i>${arCount(n,'product')}</i></a>`;
  }).join('');
  return `<div class="cn-cols"><div class="cn-secs">${secs}</div><div class="cn-sizes"></div></div>`;
}
function sizesHTML(gid,groups,prods){
  const g=groups.filter(function(x){ return x.id===gid; })[0]||null;
  const ps=prods.filter(function(p){ return p.group_id===gid; });
  const seen={},raw=[];
  ps.forEach(function(p){ (p.opt1||[]).forEach(function(s){ s=String(s||'').trim(); if(s&&!seen[s]){ seen[s]=1; raw.push(s); } }); });
  const sizes=sizeSort(raw);
  const label=sizes.some(function(s){ return s.indexOf('×')>=0||/\d/.test(s); })?'اختار المقاس':'اختار الخيار';
  const chips=sizes.map(function(s){ return `<a class="cn-chip" href="/c/${encodeURIComponent(gid)}?size=${encodeURIComponent(s)}">${bdi(esc(s))}</a>`; }).join('');
  return `<div class="cn-ttl">${sizes.length?label:'المقاسات'}</div>
    ${sizes.length?`<div class="cn-chips">${chips}</div>`:'<div class="cn-none">لا توجد مقاسات مسجّلة في هذا القسم بعد.</div>'}
    <a class="cn-all" href="/c/${encodeURIComponent(gid)}">عرض الكل في ${esc(gName(g)||'القسم')} — بالأسعار</a>`;
}
function cartCount(){
  try{
    if(window.AUTH&&AUTH.cart) return AUTH.cart().length;
    return (JSON.parse(localStorage.getItem('sm_web_cart')||'[]')||[]).length;
  }catch(e){ return 0; }
}
function updateCartBadge(){
  const n=cartCount();
  document.querySelectorAll('.cn-cart .cn-badge').forEach(function(b){ b.textContent=n>99?'99':String(n); b.hidden=!n; });
}
/* زر الحساب: وهو مش داخل، ضغطة واحدة على صفحة الدخول — مش قايمة مخفية محتاج يفتحها.
   (شكوى محمود ٢٧ ديسمبر: «مش عارف أوصل لتسجيل الدخول» من الموبايل) */
function accBlock(){
  var inNow=false, nm='';
  try{ var ss=(window.AUTH&&AUTH.sess)?AUTH.sess():null; inNow=!!ss;
    /* 2026-12-31 (محمود): اسم العميل مكان «حسابي» — الاسم الحقيقي في sm_profiles مش في auth metadata */
    var _cached=''; try{ _cached=localStorage.getItem('sm_name')||''; }catch(e){}
    nm=(ss&&ss.user&&(ss.user.user_metadata&&(ss.user.user_metadata.name||ss.user.user_metadata.full_name)))||_cached||((ss&&ss.user&&ss.user.email)||'');
  }catch(e){}
  if(!inNow){
    return '<a class="acc-btn acc-go" href="/gate.html#login" style="text-decoration:none"><span>دخول / حساب جديد</span></a>';
  }
  var label=String(nm||'').replace(/\s+/g,' ').trim()||'حسابي';
  return '<button type="button" class="acc-btn" aria-haspopup="true" aria-expanded="false" aria-controls="smAccMenu"><span data-notr title="'+esc(label)+'">'+esc(label)+'</span><svg class="acc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'
       + '<div class="acc-menu" id="smAccMenu" role="menu">'
       + '<a role="menuitem" href="/account.html" data-notr data-nar="حسابي" data-nen="My account" data-nfr="Mon compte" data-nde="Mein Konto">حسابي</a>'
       + '<a role="menuitem" href="/orders.html" data-notr data-nar="طلباتي" data-nen="My orders" data-nfr="Mes commandes" data-nde="Meine Bestellungen">طلباتي</a>'
       + '<a role="menuitem" href="#" data-notr data-nar="تسجيل خروج" data-nen="Sign out" data-nfr="Se déconnecter" data-nde="Abmelden" onclick="try{AUTH.signOut()}catch(e){};try{localStorage.removeItem(\'sm_name\')}catch(e){};location.href=\'/\';return false">تسجيل خروج</a>'
       + '</div>';
}
function header(active){
 window.__HDPAGE=active||'';
  return `<header class="top"><div class="wrap bar">
   <a class="logo" href="/"><span class="mk"><img src="${IMG_BASE}logo.png" alt="ShowMasr"></span><span>ShowMasr</span></a>
   <div class="srch" id="smSearch">
    <svg class="srch-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.7-3.7"/></svg>
    <input id="smQ" type="search" placeholder="ابحث عن منتج… علبة، شنطة، كارت" autocomplete="off" enterkeyhint="search" aria-label="ابحث في منتجات شومصر" aria-controls="smRes" aria-expanded="false">
    <button type="button" class="srch-x" id="smQx" aria-label="مسح البحث" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <div class="sres" id="smRes" role="listbox" aria-label="نتايج البحث" hidden></div>
   </div>
   <a class="wa" href="https://wa.me/${WA}" target="_blank" rel="noopener" onclick="fbLead()">${WAI}<span>اطلب على واتساب</span></a>
   <div class="acc" id="smAcc">${accBlock()}</div></div>
   ${catbar(active)}</header>`;
}
function contact(){
  return `<div class="contact" id="contact">
    <div class="cbrand"><img class="clogo" src="${IMG_BASE}logo.png" alt="ShowMasr">
      <div><b>تواصل مع شومصر</b><div class="row">خط ساخن: <a href="${HOT_TEL_HREF}">${HOT_TEL}</a></div>
      <div class="row">واتساب: <a href="${WA_LINK}">${WA_DISP}</a></div>
      <div class="row">إيميل: <a href="mailto:${MAIL}">${MAIL}</a></div>
      <div class="row">جوجل: <a href="${G_REVIEWS}" target="_blank" rel="noopener" data-notr data-nar="${G_REVIEWS_AR}" data-nen="${G_REVIEWS_EN}" data-nfr="${G_REVIEWS_FR}" data-nde="${G_REVIEWS_DE}" style="color:var(--gold-ink);font-weight:800">${G_REVIEWS_AR}</a></div></div></div>
    <div class="cfollow"><b>تابعنا</b>${socialRow()}</div></div>`;
}
/* ---- الفوتر: سطر الحقوق + شريط الهاشتاجات + جملة البحث (كلها من إعدادات المتجر) ---- */
var SITE_SET={v:{},t:0};
/* عنوان الصفحة ووصفها — كل صفحة بتحط بتاعها */
function setMeta(title,desc){
  try{
    if(title){ document.title=title; var og=document.querySelector('meta[property="og:title"]'); if(og) og.setAttribute('content',title); }
    if(desc!=null){
      var m=document.querySelector('meta[name="description"]');
      if(!m){ m=document.createElement('meta'); m.setAttribute('name','description'); document.head.appendChild(m); }
      m.setAttribute('content',String(desc));
    }
  }catch(e){}
}
function smYear(){ return new Date().getFullYear(); }
function smCopyDefault(){ return '© '+smYear()+' شومصر — جميع الحقوق محفوظة'; }
function smTagsDefault(){ return 'مطابع|بوكسات كرتون|علب تغليف|شنط كرافت|شنط كوشيه|شنط زيبر|أكياس تغليف|استيكرات لوجو|كروت شخصية|فلايرات|بروشورات|رول أب|أكواب مطبوعة|علب هدايا|طباعة أوفست|دعاية وإعلان|شومصر'; }
function smSeoDefault(){ return 'تغليف وطباعة ودعاية'; }
function smCopyText(v){
  var t=String((v&&v.copy_text)||'').trim();
  if(!t) return smCopyDefault();
  return t.replace(/\{year\}/gi,String(smYear())).replace(/\{السنة\}/g,String(smYear()));
}
function smTagList(v){
  var h=v&&v.hashtags, arr;
  if(Object.prototype.toString.call(h)==='[object Array]') arr=h.slice();
  else arr=String(h||'').split(/[\n,]+/);
  arr=arr.map(function(x){ return String(x==null?'':x).trim(); }).filter(Boolean);
  if(!arr.length) arr=smTagsDefault().split('|');
  return arr;
}
/* كل هاشتاج في سطر في الإعدادات، والفاصل (•) بيتحط هنا لوحده */
function smTagsText(v){
  return smTagList(v).map(function(t){ return String(t).replace(/^#+/,''); }).join(' - ');
}
function smSeoText(v){ var t=String((v&&v.seo_line)||'').trim(); return t||smSeoDefault(); }
function smApplySettings(v){
  v=v||{};
  var c=document.getElementById('smCopy'); if(c) c.textContent=smCopyText(v);
  var tags=smTagsText(v);
  var _t1=document.getElementById('smTag1');
  if(_t1){ _t1.textContent=tags;
    var _t2=document.getElementById('smTag2');
    if(!_t2){ _t2=_t1.cloneNode(true); _t2.id='smTag2'; _t2.setAttribute('aria-hidden','true'); _t1.parentNode.appendChild(_t2); }
    else { _t2.textContent=tags; }
  }
  var s=document.getElementById('smSeo'); if(s) s.textContent=smSeoText(v);
  smApplyRemote(v);
}
function smLoadSettings(){
  var c=null; try{ c=JSON.parse(localStorage.getItem('sm_set')||sessionStorage.getItem('sm_set')||'null'); }catch(e){}
  if(c && (Date.now()-c.t)<60000){ SITE_SET={v:c.v||{},t:c.t}; smApplySettings(c.v); return; }
  apiCat('settings?select=value&key=eq.store').then(function(rows){
    var v=(rows&&rows[0]&&rows[0].value)||{};
    SITE_SET={v:v,t:Date.now()};
    try{ localStorage.setItem('sm_set',JSON.stringify({v:v,t:SITE_SET.t})); }catch(e){}
    smApplySettings(v);
  }).catch(function(){});
}
if(document.readyState!=='loading') setTimeout(smLoadSettings,0);
else document.addEventListener('DOMContentLoaded',smLoadSettings);

function footer(){
  return `<footer><div class="wrap fg">
   <div class="fbrand"><div class="fb-name"><img src="${IMG_BASE}logo.png" alt="ShowMasr"><b>ShowMasr</b></div>
     <div style="margin-top:8px">تغليف وطباعة ودعاية</div>${socialRow()}</div>
   <div><b>الأقسام</b><div style="margin-top:6px">${CATS.map(([c,l])=>`<a data-cat="${esc(c)}" href="${catHref(c)}" style="display:block;margin-top:4px">${l}</a>`).join('')}</div></div>
   <div><b>تواصل</b><div style="margin-top:6px">
     <a href="/contact.html" style="display:block;margin-top:4px">تواصل معنا</a>
     <a href="${WA_LINK}" style="display:block;margin-top:4px">واتساب ${WA_DISP}</a>
     <a href="${HOT_TEL_HREF}" style="display:block;margin-top:4px">خط ساخن ${HOT_TEL}</a>
     <a href="mailto:${MAIL}" style="display:block;margin-top:4px">${MAIL}</a>
     <a href="https://share.google/EcyxUO2w2sXqye2iA" target="_blank" rel="noopener" style="display:block;margin-top:4px">مكاننا على الخريطة</a>
     <a href="${G_REVIEWS}" target="_blank" rel="noopener" data-notr data-nar="${G_REVIEWS_AR}" data-nen="${G_REVIEWS_EN}" data-nfr="${G_REVIEWS_FR}" data-nde="${G_REVIEWS_DE}" style="display:block;margin-top:4px;color:var(--gold-ink);font-weight:800">${G_REVIEWS_AR}</a>
     <a href="/privacy.html" style="display:block;margin-top:4px">سياسة الخصوصية</a>
     <a href="/terms.html" style="display:block;margin-top:4px">الشروط والأحكام</a></div></div>
   <div class="fbar"><div class="fcopy" id="smCopy">${esc(smCopyDefault())}</div>
     <div class="fseo" id="smSeo">${esc(smSeoDefault())}</div>
   </div></div></footer>`;
}

/* ================= product search (site's own products only) ================= */
function norm(s){
  return String(s==null?'':s).toLowerCase()
    .replace(/[\u0660-\u0669]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x0660+48))
    .replace(/[\u06F0-\u06F9]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x06F0+48))
    .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
    .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
    .replace(/[\u00C0-\u017F]/g,c=>c.normalize('NFD').replace(/[\u0300-\u036f]/g,''))
    .replace(/ß/g,'ss').replace(/œ/g,'oe')
    .replace(/[^\u0621-\u064A0-9a-z\s]/g,' ')
    .replace(/\s+/g,' ').trim();
}
/* 2026-12-27: جذور عربية خفيفة — «منتجات» تلاقي «منتج»، و«أكياس» تلاقي «كيس» */
function arForms(t){
  const out=[t]; const seen={}; seen[t]=1;
  const add=function(x){ if(x&&x.length>=2&&!seen[x]){ seen[x]=1; out.push(x); } };
  const stripLead=function(b){
    const m=String(b).match(/^(?:وال|بال|كال|فال|ال|و|ب|ل|ف)(.{2,})$/);
    return m?m[1]:null;
  };
  const bases=[t]; const l0=stripLead(t); if(l0) bases.push(l0);
  bases.forEach(function(b){ add(b); });
  const sufs=['ات','ون','ين','ان','ها','هم','هن','كم','كن','نا','ية','يه','ه','ك','ي'];
  bases.slice().forEach(function(b){
    sufs.forEach(function(suf){
      if(b.length>suf.length+1 && b.slice(-suf.length)===suf){
        const st=b.slice(0,-suf.length);
        add(st); const l1=stripLead(st); if(l1) add(l1);
      }
    });
  });
  return out;
}
/* what a customer types -> the family (group id) or the whole section (#cat) it means */
const SYN={
  'علبه':['g-box','g-gift'],'علب':['g-box','g-gift'],'علبة':['g-box','g-gift'],'علبه هدايا':['g-gift'],'بوكس':['g-box'],'بوكسات':['g-box'],'بوكسه':['g-box'],
  'كرتونه':['g-box'],'كراتين':['g-box'],'صندوق':['g-box'],'صناديق':['g-box'],'باكدج':['g-box'],
  'شنطه':['g-bags','g-couche','g-zipper'],'شنط':['g-bags','g-couche','g-zipper'],'شنتة':['g-bags','g-couche','g-zipper'],
  'كيس':['g-bags','g-couche','g-zipper'],'اكياس':['g-bags','g-couche','g-zipper'],'اكياس ورقيه':['g-bags'],'شوال':['g-bags'],'باج':['g-bags','g-couche'],
  'كرافت':['g-bags','g-box'],'كوشيه':['g-couche'],'جرار':['g-zipper'],'سحاب':['g-zipper'],'زيب':['g-zipper'],
  'كارت':['g-cards'],'كروت':['g-cards'],'فيزيت':['g-cards'],'بزنس كارد':['g-cards'],'بطاقه':['g-cards'],'بطاقات':['g-cards'],'كارته':['g-cards'],
  'استيكر':['g-sticker'],'ستيكر':['g-sticker'],'استيكرات':['g-sticker'],'ستيكرات':['g-sticker'],'ملصق':['g-sticker'],'ملصقات':['g-sticker'],'لاصق':['g-sticker'],'لوجو':['g-sticker'],
  'فلاير':['g-brochure'],'فلايرات':['g-brochure'],'بروشور':['g-brochure'],'بروشورات':['g-brochure'],'منشور':['g-brochure'],'كتالوج':['g-brochure'],
  'كوب':['g-cups'],'اكواب':['g-cups'],'مج':['g-cups'],'مجات':['g-cups'],
  'رول':['g-rollup'],'استاند':['g-rollup'],'ستاند':['g-rollup'],'بانر':['g-rollup'],'بنر':['g-rollup'],'رول اب':['g-rollup'],
  'هديه':['g-gift'],'هدايا':['g-gift'],
  'تغليف':['#تغليف'],'باكينج':['#تغليف'],'تعبئه':['#تغليف'],'تعبيه':['#تغليف'],'باكج':['#تغليف'],
  'طباعه':['#طباعة'],'مطبوع':['#طباعة'],'طبع':['#طباعة'],'برنت':['#طباعة'],
  'دعايه':['#دعاية'],'اعلان':['#دعاية'],'اعلانات':['#دعاية'],'دعائي':['#دعاية'],'اعلانيه':['#دعاية'],
  /* زيادة ٢٥ ديسمبر: كلمات كل قسم فرعي في الكتالوج الحالي */
  'كرتون':['g-box'],'كارتون':['g-box'],'كراتين':['g-box'],'صناديق':['g-box'],'بوكسات':['g-box'],
  'قش':['g-straw'],'اكياس قش':['g-straw'],'شوال':['g-bags','g-straw'],
  'زبده':['g-butter'],'ورق زبده':['g-butter'],'بتر':['g-butter'],
  'خيش':['g-hessian'],'بكر':['g-hessian'],'بكره':['g-hessian'],
  'فرخ':['g-kraft'],'افرخ':['g-kraft'],'فرخ كرافت':['g-kraft'],
  'تيكت':['g-ticket'],'تكت':['g-ticket'],'تذاكر':['g-ticket'],'تزكره':['g-ticket'],
  'كوشيه':['g-couche'],'مطفي':['g-couche'],'لامع':['g-couche'],
  'تقفيل':['g-box'],'ذاتي':['g-box'],'مضلع':['g-box'],'ميكرو':['g-box'],
  'بلاستيك':['g-bags','g-zipper'],'ورقي':['g-bags'],'ورقيه':['g-bags']
};
// Localized search prompts must find the same catalog even when product names are stored in Arabic.
const LOCAL_SEARCH_WORDS={
  'g-box':'box boxes carton cardboard boite boites karton kartons schachtel schachteln',
  'g-bags':'bag bags paper kraft sac sacs papier tasche taschen beutel papiertute papiertuten',
  'g-couche':'bag bags paper coated sac sacs papier couche tasche taschen beutel',
  'g-zipper':'bag bags zipper zip pouch pouches sac sacs sachet sachets beutel verschlussbeutel',
  'g-gift':'gift gifts box boxes boite boites cadeau cadeaux geschenk geschenke geschenkbox',
  'g-cards':'business card cards visit carte cartes visite karte karten visitenkarte visitenkarten',
  'g-sticker':'sticker stickers labels label decal decals logo autocollant autocollants etiquette etiquettes aufkleber etikett etiketten',
  'g-brochure':'flyer flyers brochure brochures leaflet leaflets depliant depliants broschure broschuren',
  'g-cups':'cup cups mug mugs gobelet gobelets tasse tasses becher',
  'g-rollup':'roll up rollup banner banners stand stands banniere bannieres banderole banderoles',
  '#تغليف':'packaging emballage verpackung', '#طباعة':'printing impression druck', '#دعاية':'advertising publicite werbung'
};
Object.keys(LOCAL_SEARCH_WORDS).forEach(function(family){
  LOCAL_SEARCH_WORDS[family].split(' ').forEach(function(word){ (SYN[word]||(SYN[word]=[])).push(family); });
});
let IDX=null, _reval=false;
/* جلب طازج للأقسام/المنتجات — بيستخدم في التحديث الصامت */
function _fetchIndex(){
  return Promise.all([
    apiCat('products?select=lean&active=eq.true&order=sort.asc,created_at.desc'),
    apiCat('product_groups?select=*&active=eq.true&order=sort.asc')
  ]).then(function(r){
    return {products:(r[0]||[]).filter(p=>!p.parent_id),groups:r[1]||[]};
  });
}
/* الكاش القديم بيظهر فورًا، وفي نفس اللحظة بنجيب نسخة جديدة:
   أي تعديل من الإدارة (قسم/منتج/صورة/اسم/ترتيب) بيظهر من غير ما العميل يقفل التطبيق */
function _revalidate(cachedData){
  if(_reval) return; _reval=true;
  _fetchIndex().then(function(fresh){
    var a=JSON.stringify(fresh), b='';
    try{ b=JSON.stringify(cachedData||{}); }catch(e){}
    if(a===b) return;
    try{ sessionStorage.setItem('smIdx',JSON.stringify({t:Date.now(),d:fresh})); }catch(e){}
    IDX=null;
    if(typeof window.__SM_REFRESH==='function'){ try{ window.__SM_REFRESH(); return; }catch(e){} }
    try{ document.dispatchEvent(new CustomEvent('sm:catalog')); }catch(e){}
  }).catch(function(){});
}
function loadIndex(){
  if(IDX) return IDX;
  let cached=null;
  try{ cached=JSON.parse(sessionStorage.getItem('smIdx')||'null'); }catch(e){}
  if(cached&&cached.d){
    IDX=Promise.resolve(cached.d);
    setTimeout(function(){ _revalidate(cached.d); },0);
    return IDX;
  }
  IDX=Promise.all([
    apiCat('products?select=lean&active=eq.true&order=sort.asc,created_at.desc'),
    apiCat('product_groups?select=*&active=eq.true&order=sort.asc')
  ]).then(function(r){
    const d={products:(r[0]||[]).filter(p=>!p.parent_id),groups:r[1]||[]};
    try{ sessionStorage.setItem('smIdx',JSON.stringify({t:Date.now(),d:d})); }catch(e){}
    return d;
  }).catch(function(e){ IDX=null; throw e; });
  return IDX;
}
function search(q){
  const nq=norm(q);
  if(!nq) return Promise.resolve({q:'',items:[],total:0});
  const words=nq.split(' ').filter(Boolean);
  const useful=words.filter(t=>!/^(?:of|for|de|du|des|la|le|les|en|fur|mit|aus)$/.test(t));
  const toks=useful.length?useful:words;
  return loadIndex().then(function(d){
    const gById={}; d.groups.forEach(g=>{gById[g.id]=g;});
    const out=[];
    d.products.forEach(function(p){
      const g=gById[p.group_id]||null;
      const mm=((p.product_materials)||[]).filter(m=>m&&m.active!==false);
      const mats=mm.map(m=>m.name).join(' ');
      const specs=mm.map(m=>m.specs||'').join(' ');
      const sizes=((p.opt1)||[]).join(' ');
      const hay=norm([p.name,p.description||'',p.qty_unit,g&&g.name,g&&g.cat,p.cat,mats,specs,sizes,p.print_note||'',p.id].join(' '));
      let ok=true, score=0;
      toks.forEach(function(t){
        let hit=false, byFamily=false;
        const syn=SYN[t];
        if(syn){
          syn.forEach(function(s){
            if(s.charAt(0)==='#'){ if((p.cat||'')===s.slice(1)){ hit=true; score+=1; } }
            else if(p.group_id===s){ hit=true; byFamily=true; score+=2; }
          });
        }
        if(!hit){
          const forms=(t.length>3 && t.indexOf('ال')===0)?[t,t.slice(2)]:(t.length>2?[t,'ال'+t]:[t]);
          for(let fi=0; fi<forms.length; fi++){
            if(hay.indexOf(forms[fi])>=0){ hit=true; score+=(fi===0?1:1); break; }
          }
        }
        /* الجمع/المفرد والأداة: «منتجات» = «منتج» */
        if(!hit){
          const vf=arForms(t);
          for(let vi=1; vi<vf.length; vi++){
            if(vf[vi].length>=3 && hay.indexOf(vf[vi])>=0){ hit=true; score+=1; break; }
          }
        }
        /* نفس الجذور في القاموس المختصر (SYN) */
        if(!hit){
          const vf=arForms(t);
          for(let vi=1; vi<vf.length && !hit; vi++){
            const sy2=SYN[vf[vi]];
            if(sy2){ sy2.forEach(function(s2){
              if(String(s2).charAt(0)==='#'){ if((p.cat||'')===String(s2).slice(1)){ hit=true; score+=1; } }
              else if(p.group_id===s2){ hit=true; byFamily=true; score+=2; }
            }); }
          }
        }
        if(!hit) ok=false;
      });
      if(ok) out.push({p:p,g:g,score:score+(norm(p.name).indexOf(toks[0])===0?4:0)});
    });
    out.sort(function(a,b){ return b.score-a.score || String(a.p.name).localeCompare(String(b.p.name),'ar'); });
    return {q:q,items:out,total:out.length};
  });
}
function resultHTML(res){
  if(!res.q) return '';
  if(!res.total){
    return '<div class="sres-empty"><b>لا توجد منتجات مطابقة</b><span>جرّب: علبة، حقيبة، كارت، استيكر، فلاير، رول أب</span></div>';
  }
  const rows=res.items.slice(0,6).map(function(it){
    const u=img((it.p.images||[])[0])||cover(it.p.group_id);
    return `<a class="srow" role="option" href="/p/${encodeURIComponent(it.p.id)}">
      <span class="sim">${u?`<img src="${OPTIMG(u,400)}"${OPTATTR(u)} alt="" loading="lazy">`:ICON}</span>
      <span class="stx"><b>${bdi(esc(pName(it.p)))}</b><i data-notr>${esc(gName(it.g)||it.p.cat||'')}</i></span>
      ${hasPrice(it.p)?`<span class="spr">${money(priceOf(it.p))} ج.م<span style="font-size:11px;color:var(--mut)"> / ${unitLabel(it.p)}</span></span>`:`<span class="spr">حسب المقاس</span>`}</a>`;
  }).join('');
  return rows+`<a class="sall" href="/search.html?q=${encodeURIComponent(res.q)}">شوف كل النتايج (${res.total})</a>`;
}
/* ---- WhatsApp: every wa.me link says who it is and which page they came from ---- */
function waText(extra){
  var u=null;
  try{ var s=(window.AUTH&&AUTH.sess)?AUTH.sess():null; u=s&&s.user; }catch(e){}
  var md=(u&&u.user_metadata)||{};
  var name=md.name||md.full_name||'';
  var phone=md.phone||'';
  var L=['مرحبًا شومصر'];
  if(name||phone) L.push('أنا '+(name||'')+(phone?(' — '+phone):''));
  L.push('جاي من الموقع');
  L.push('الصفحة: '+location.href);
  if(extra) L.push(extra);
  return L.join('\n');
}
function fbLead(){ try{ if(window.SM_FB) SM_FB.track('Lead',{content_category:'whatsapp_contact'}); }catch(e){} }
function waHref(extra){ return 'https://wa.me/'+WA+'?text='+encodeURIComponent(waText(extra)); }
/* ---- واتساب: أي زرار مستقل بيفتح فورم الأول (اسم + موبايل + عايز إيه)،
   والطلب يتحفظ في الداتا كتذكرة دعم من المصدر «الموقع»، وبعدها واتساب بالبيانات كاملة.
   زرار إتمام الطلب في السلة وصفحة التأكيد مستثنيين — دول بيروحوا واتساب بنص الطلب زي ما هو. */
var LEAD_RPC='sm_lead_create';
function leadIsOrder(own,a){
  if(/^الاسم:/.test(own)||/^طلب جديد من شومصر/.test(own)||/^طلب شومصر/.test(own)||/كود الطلب:/.test(own)) return true;
  try{ if(a&&a.closest&&a.closest('#done')) return true; }catch(e){}
  return false;
}
function leadPhoneOk(v){ return /^01[0125]\d{8}$/.test(String(v||'').replace(/\D/g,'')); }
function leadMsg(o){
  var L=['طلب من الموقع — شومصر'];
  L.push('الاسم: '+o.name);
  L.push('الموبايل: '+o.phone);
  L.push('الطلب: '+o.want);
  if(o.no) L.push('رقم الطلب: '+o.no);
  try{ L.push('الصفحة: '+location.href); }catch(e){}
  return L.join('\n');
}
function leadOpen(ownText){
  if(document.getElementById('smLead')) return;
  var ov=document.createElement('div');
  ov.id='smLead';
  ov.innerHTML='<div class="sml-bg"></div><div class="sml-card" role="dialog" aria-modal="true" aria-label="بياناتك">'
   +'<div class="sml-h">طلب جديد</div>'
   +'<div class="sml-s">يرجى إدخال بياناتك لتسجيل طلبك، ثم إرسال نفس البيانات إلى فريق المبيعات عبر واتساب.</div>'
   +'<label class="sml-l" for="smlName">الاسم</label><input id="smlName" class="sml-i" autocomplete="name">'
   +'<div class="sml-e" id="smlEName"></div>'
   +'<label class="sml-l" for="smlPhone">رقم الهاتف (واتساب)</label><input id="smlPhone" class="sml-i" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx">'
   +'<div class="sml-e" id="smlEPhone"></div>'
   +'<label class="sml-l" for="smlWant">كيف يمكننا مساعدتك؟</label><textarea id="smlWant" class="sml-i" rows="3" placeholder="اكتب تفاصيل طلبك هنا">'+(ownText?('') : '')+'</textarea>'
   +'<div class="sml-e" id="smlEWant"></div>'
   +'<div class="sml-b"><button type="button" id="smlGo" class="sml-y">إرسال الطلب</button><button type="button" id="smlX" class="sml-n">إلغاء</button></div>'
   +'<div class="sml-note">تُستخدم بياناتك للرد على طلبك فقط.</div>'
   +'</div>'
   +'<style>'
   +'#smLead{position:fixed;inset:0;z-index:10000;font-family:inherit;direction:rtl}'
   +'#smLead .sml-bg{position:absolute;inset:0;background:rgba(0,0,0,.45)}'
   +'#smLead .sml-card{position:relative;max-width:440px;margin:8vh auto 0;background:var(--card,#fff);color:var(--ink,#221c17);border-radius:18px;padding:18px;box-shadow:0 20px 60px rgba(0,0,0,.3);max-height:86vh;overflow:auto}'
   +'#smLead .sml-h{font-weight:900;font-size:17px;margin-bottom:4px}'
   +'#smLead .sml-s{font-size:12.5px;line-height:1.85;color:var(--mut,#6b6b6b);margin-bottom:12px}'
   +'#smLead .sml-l{display:block;font-size:12.5px;font-weight:800;margin:9px 0 5px}'
   +'#smLead .sml-i{width:100%;padding:12px;border-radius:12px;border:1.5px solid var(--line,#e7ddd3);font-family:inherit;font-size:14px;background:var(--card,#fff);color:inherit;box-sizing:border-box}'
   +'#smLead .sml-i.bad{border-color:var(--err);background:#FFF7F4}'
   +'#smLead .sml-e{display:none;color:var(--err);font-size:12px;font-weight:800;margin-top:4px}'
   +'#smLead .sml-b{display:flex;gap:8px;margin-top:14px}'
   +'#smLead button{font-family:inherit;font-weight:900;font-size:14px;border-radius:12px;padding:13px 16px;cursor:pointer;border:0}'
   +'#smLead .sml-y{flex:1;background:linear-gradient(180deg,var(--or2,#ffa04d),var(--or,#F26522));color:#fff}'
   +'#smLead .sml-n{background:transparent;color:var(--mut,#6b6b6b);border:1.5px solid var(--line,#e7ddd3);flex:0 0 auto;white-space:nowrap}'
   +'#smLead .sml-note{font-size:11px;color:var(--mut,#6b6b6b);margin-top:9px;text-align:center}'
   +'</style>';
  document.body.appendChild(ov);
  var lastFocus=document.activeElement;
  function close(){ try{ ov.remove(); if(lastFocus&&lastFocus.focus) lastFocus.focus(); }catch(e){} }
  ov.querySelector('.sml-bg').onclick=close;
  ov.querySelector('#smlX').onclick=close;
  document.addEventListener('keydown',function esc(e){ if(e.key==='Escape'){ close(); document.removeEventListener('keydown',esc); } });
  function err(id,box,txt){ var i=ov.querySelector('#'+id), b=ov.querySelector('#'+box); if(b){ b.textContent=txt||''; b.style.display=txt?'block':'none'; } if(i) i.classList[txt?'add':'remove']('bad'); }
  ov.querySelector('#smlGo').onclick=async function(){
    var name=(ov.querySelector('#smlName').value||'').trim();
    var phone=(ov.querySelector('#smlPhone').value||'').replace(/\D/g,'');
    var want=(ov.querySelector('#smlWant').value||'').trim();
    err('smlName','smlEName',''); err('smlPhone','smlEPhone',''); err('smlWant','smlEWant','');
    var bad=null;
    if(name.length<3){ err('smlName','smlEName','يرجى إدخال الاسم.'); bad=bad||'smlName'; }
    if(!leadPhoneOk(phone)){ err('smlPhone','smlEPhone','يرجى إدخال رقم هاتف صحيح (11 رقمًا يبدأ بـ010 أو 011 أو 012 أو 015).'); bad=bad||'smlPhone'; }
    if(want.length<3){ err('smlWant','smlEWant','يرجى كتابة تفاصيل الطلب.'); bad=bad||'smlWant'; }
    if(bad){ try{ ov.querySelector('#'+bad).focus(); }catch(e){} return; }
    var btn=this, lbl=btn.textContent; btn.disabled=true; btn.textContent='جارٍ التسجيل…';
    var no='', errCode='';
    try{
      var r=await fetch(SB_URL+'/rest/v1/rpc/'+LEAD_RPC,{method:'POST',headers:{'apikey':SB_KEY,'Authorization':'Bearer '+SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_name:name,p_phone:phone,p_want:want,p_page:location.href,p_src:'site'})});
      var raw=await r.text();
      if(r.ok){
        /* الدالة بترجّع كود نصي زي "LD-1001" (PostgREST بيرجّعه JSON string) */
        try{ var j=JSON.parse(raw); no=(typeof j==='string')?j:String((j&&(j.no||j.code))||raw||''); }
        catch(e){ no=String(raw||'').replace(/^"|"$/g,'').trim(); }
      } else {
        try{ var je=JSON.parse(raw); errCode=String((je&&je.message)||''); }catch(e){ errCode=raw; }
      }
    }catch(e){ errCode='NET'; }
    try{ if(window.SM_FB) SM_FB.track('Lead',{content_category:'site_form'}); }catch(e){}
    if(!no){
      btn.disabled=false; btn.textContent=lbl;
      if(/NAME_TOO_SHORT/.test(errCode)){ err('smlName','smlEName','يرجى إدخال الاسم بالكامل.'); return; }
      if(/PHONE_INVALID/.test(errCode)){ err('smlPhone','smlEPhone','يرجى إدخال رقم هاتف صحيح (11 رقمًا يبدأ بـ010 أو 011 أو 012 أو 015).'); return; }
      /* لو التسجيل وقع، منمنعش العميل: بنكمّل واتساب بالبيانات ونقول إن فريق المبيعات هيسجّل الطلب */
    }
    var url='https://wa.me/'+WA+'?text='+encodeURIComponent(leadMsg({name:name,phone:phone,want:want,no:no}));
    /* كود الطلب بيظهر للعميل الأول، وبعدها بيدوس يفتح واتساب */
    var card=ov.querySelector('.sml-card');
    if(card){
      card.innerHTML='<div class="sml-h">'+(no?'تم تسجيل طلبك بنجاح':'جارٍ التحويل')+'</div>'
        +(no?('<div class="sml-no" dir="ltr">'+no+'</div><div class="sml-s">رقم الطلب أعلاه. تلقّى فريق المبيعات طلبك، ويمكنك إرسال نفس البيانات عبر واتساب بالزر الأخضر.</div>')
            :'<div class="sml-s">سيتم فتح واتساب ببياناتك. وإذا لم يُسجَّل الطلب، فسيسجّله فريق المبيعات من المحادثة.</div>')
        +'<div class="sml-b"><button type="button" id="smlWa" class="sml-y">متابعة الطلب عبر واتساب</button><button type="button" id="smlX2" class="sml-n">إغلاق</button></div>'
        +'<div class="sml-note">إذا تعذّر فتح واتساب، فطلبك محفوظ لدينا ورقم الطلب أعلاه كافٍ للمتابعة.</div>'
        +'<style>.sml-no{font-weight:900;font-size:26px;letter-spacing:1.5px;margin:6px 0 8px;color:var(--or,#F26522)}</style>';
      card.querySelector('#smlWa').onclick=function(){ try{ window.open(url,'_blank','noopener'); }catch(e){ location.href=url; } close(); };
      card.querySelector('#smlX2').onclick=close;
      try{ card.querySelector('#smlWa').focus(); }catch(e){}
      return;
    }
    try{ window.open(url,'_blank','noopener'); }catch(e){ location.href=url; }
    close();
  };
  setTimeout(function(){ try{ ov.querySelector('#smlName').focus(); }catch(e){} },80);
}
(function patchWaForm(){
  document.addEventListener('click',function(ev){
    var t=ev.target, a=(t&&t.closest)?t.closest('a[href*="wa.me/"]'):null;
    if(!a) return;
    var own='';
    try{ var q=new URL(a.href).searchParams.get('text'); own=q?decodeURIComponent(q):''; }catch(e){}
    if(leadIsOrder(own,a)) return;   /* زرار الطلب: يفتح زي ما هو */
    ev.preventDefault();
    leadOpen('');
  },true);
})();


/* يعزل مقاسات زي 12.5 × 12.5 × 5 ككتلة LTR عشان متتقلبش في العربي */
function fixSizes(s){ return String(s==null?'':s).replace(/(\d+(?:\.\d+)?(?:\s*[×xX]\s*\d+(?:\.\d+)?)+)/g,'<bdi dir="ltr">$1</bdi>'); }

/* ---- واتساب لكل طلب: النص واللينك والـQR بيتبنوا من بيانات الطلب ده بس (مفيش لينك ثابت) ---- */
var WA_ORDER_NUM='201270203871';
/* عزل أي مقاس فيه × جوه كتلة LTR — عشان واتساب ما يقلبش «15 × 20 × 8» */
function ltrRun(v){ return '\u2066'+String(v==null?'':v).trim()+'\u2069'; }
function sizeSafe(name){
  /* المقاس بيتقفل بترتيب LTR ومضغوط زي الشكل المعتمد: 14×14×14 */
  return String(name==null?'':name).replace(/(\d+(?:[.,]\d+)?(?:\s*[×xX*]\s*\d+(?:[.,]\d+)?)+)/g,function(m){
    return ltrRun(m.replace(/\s*[×xX*]\s*/g,'×'));
  });
}
function money2(n){ return money(n); }
/* سطر سعر البند: الكمية × سعر الوحدة = الإجمالي، مرة واحدة، وبوضوح لو السعر لكل كذا وحدة */
function priceLine(l){
  const qty=Number(l.qty)||0, price=Number(l.price)||0, per=Number(l.per)>0?Number(l.per):1;
  const unit=String(l.unit||'قطعة').trim();
  const head=ltrRun(qty)+' '+unit;
  if(!(price>0)) return head+' — السعر مش متسجل على البند ده، المبيعات هتأكده';
  const tot=lineTotalOf(l);
  const tq=Number(l.tier_q)||0, tt=Number(l.tier_t)||0;
  if(tq>0&&tt>0) return head+' — العرض: '+ltrRun(tq)+' = '+money(tt)+' ج.م · الإجمالي '+money(tot)+' ج.م';
  if(per>1) return head+' — '+money(price)+' ج.م لكل '+ltrRun(per)+' '+unit+' = '+money(tot)+' ج.م';
  return head+' × '+money(price)+' = '+money(tot)+' ج.م';
}
function printLine(l){
  if(l.custom) return null;
  if(!l.print_on) return null; /* البند السادة مالوش أي سطر طباعة */
  var t='الطباعة: مطبوع — '+(l.print_note||'لوجو لون واحد وجه واحد');
  if(Number(l.print_faces)===2 && !/وجه/.test(String(l.print_note||''))) t+=' — وجهين';
  if(String(l.print_color_name||'').trim()) t+=' — اللون: '+String(l.print_color_name).trim();
  if(l.file) t+=' — الملف: '+l.file;
  else t+=' — '+(l.file_mode==='whatsapp'?'التصميم يُرسَل عبر واتساب':'هبعت ملف اللوجو في نفس المحادثة');
  /* السعر المكتوب هو سعر السادة — تكلفة الطباعة والتصميم بتتحدد مع المبيعات */
  if(l.print_mode==='plain_and_print') t+=' — تكلفة الطباعة والتصميم بتتحدد مع المبيعات وتتضاف على الفاتورة';
  return t;
}
/* نص طلب السلة: بلوك منفصل لكل بند + فاصل سطر فاضي + مقاس كامل + إجمالي محسوب من البنود */
/* نص الطلب بالفورمة القديمة اللي محمود رجّع لها (٢٢ ديسمبر ٦:٣٦ م):
   رقم الطلب فوق، بيانات العميل، عدد البنود، فاصل، وكل بند بأسطره (المقاس/الكمية/الطباعة/التصميم/الملف/سعر البند)،
   ثم المنتجات والإجمالي والسطرين الختاميين. البند السادة مالوش أي سطر طباعة/تصميم/ملف. */
function sepLine(){ return '------------------'; } /* ١٨ شرطة في سطر لوحدها */
function sizeOf(l){
  if(l.size) return String(l.size).trim();
  var m=String(l.name||'').match(/(\d+(?:[.,]\d+)?(?:\s*[×xX*]\s*\d+(?:[.,]\d+)?)+)/);
  return m?m[1].replace(/\s*[×xX*]\s*/g,' × '):'';
}
/* منتج مالوش طباعة أصلاً (ركن سادة) مايظهرش عليه أي سطر طباعة/تصميم/ملف حتى لو البند اتسجل مطبوع */
function canPrint(l){
  if(!l) return false;
  if(l.print_enabled===false) return false;
  if(String(l.print_mode||'')==='plain_only') return false;
  return !!l.print_on;
}
function designLine(l){
  if(l.design_service==='ready'||l.design==='ready'||l.design_choice==='ready') return 'لديّ التصميم';
  if(l.design_service||l.design) return 'مطلوب تصميم من شومصر';
  return 'لديّ التصميم';
}
function cartWaText(o){
  /* المصدر الموحّد للنص المعتمد: ordertext.js (نفس الملف بيستخدمه الموقع واللوحة) */
  if(window.SM_ORDER_TEXT&&window.SM_ORDER_TEXT!==cartWaText) return window.SM_ORDER_TEXT(o);
  o=o||{}; const its=o.items||[]; const L=[];
  L.push('طلب جديد من شومصر'+(o.id?(' — '+ltrRun(o.id)):''));
  if(o.name) L.push('الاسم: '+o.name);
  if(o.phone) L.push('الموبايل: '+ltrRun(o.phone));
  if(o.address) L.push('التوصيل: '+o.address);
  L.push('عدد البنود: '+ltrRun(its.length));
  /* اللوجو: من البنود اللي منتجها بيقبل طباعة فعلاً */
  var anyPrintPre=its.some(function(l){ return canPrint(l); });
  var anyFile=its.some(function(l){ return canPrint(l)&&l.file; });
  L.push('اللوجو: '+(anyPrintPre?(anyFile?'مع الطلب':'لم يُرسَل بعد'):'غير مطلوب'));
  L.push(sepLine());
  var sum=0, ask=false, anyPrint=false;
  its.forEach(function(l,i){
    var qty=Number(l.qty)||0, price=Number(l.price)||0, per=Number(l.per)>0?Number(l.per):1;
    var lineTotal=price>0?lineTotalOf(l):(Number(l.line_total||l.total)||0);
    L.push((i+1)+') '+sizeSafe(l.custom?l.name:(l.name+(l.material_name?(' — '+l.material_name):''))));
    if(l.custom){
      L.push('مقاس مخصوص: '+ltrRun(l.custom_size||''));
      if(l.custom_specs) L.push('المواصفات: '+l.custom_specs);
      L.push('الكمية: '+ltrRun(qty)+' '+String(l.unit||'قطعة').trim());
      L.push('سعر البند: يحدّده فريق المبيعات حسب المقاس');
      ask=true;
    } else {
      var sz=sizeOf(l);
      if(sz) L.push('المقاس: '+ltrRun(sz));
      L.push('الكمية: '+ltrRun(qty)+' '+String(l.unit||'قطعة').trim());
      if(l.print_on&&canPrint(l)){
        anyPrint=true;
        L.push('الطباعة: '+(l.print_note||'لوجو لون واحد وجه واحد'));
        L.push('التصميم: '+designLine(l));
        L.push('الملف: '+(l.file?String(l.file):'لم يُرسَل بعد'));
      }
      if(price>0||lineTotal>0) L.push('سعر البند: '+money(lineTotal)+' ج.م');
      else { L.push('سعر البند: غير مسجّل، ويؤكّده فريق المبيعات'); ask=true; }
      if(price>0) sum+=lineTotal;
    }
    L.push(sepLine());
  });
  /* مجموع البنود هو الأصل — بنستخدم إجمالي السيرفر بس لو البنود مش مسعّرة */
  var total=sum>0?sum:((o.total!=null&&Number(o.total)>0)?Number(o.total):0);
  L.push('المنتجات: '+money(total)+' ج.م');
  L.push('الإجمالي: '+money(total)+' ج.م');
  /* بند من غير سعر (مقاس مخصوص أو منتج لسه مسعّرش): الطلب لازم يبان إن فيه بند مستني عرض سعر */
  if(ask) L.push('توجد بنود بمقاس خاص تُسعَّر بعرض سعر.');
  L.push('أي تكلفة غير مشمولة — الطباعة في البنود السادة، أو التصميم، أو الشحن — تُضاف على حدة ويتم الاتفاق عليها على واتساب قبل التنفيذ.');
  if(anyPrint) L.push('السعر المذكور هو سعر البند بالمواصفات المختارة، وتُضاف تكلفة الطباعة والتصميم على حدة.');
  return L.join('\n');
}
function orderText(o){
  o=o||{};
  /* 2026-12-31: source وguest لازم يعدّوا للباني — كانوا بيتشالوا هنا فالسطر كان بيطلع «عميل مسجل» للزائر */
  return cartWaText({id:o.id,name:o.name,phone:o.phone,address:o.address,source:o.source,guest:o.guest,total:(o.total!=null?o.total:null),items:(o.items||[]).map(function(it){
    var _q=Number(it.qty)||0;
    var _p=null;
    if(it.price!=null&&Number(it.price)>0) _p=Number(it.price);
    else if(it.unit_price!=null&&Number(it.unit_price)>0) _p=Number(it.unit_price);
    else if(it.tier_price!=null&&_q>0) _p=Number(it.tier_price)/_q;
    else if(it.total!=null&&_q>0) _p=Number(it.total)/_q;
    return {name:it.name||it.product_name,qty:it.qty,unit:it.unit||it.qty_unit,price:_p,per:(it.per!=null?it.per:1),print_on:!!it.print_on,print_note:(it.print_note!=null?it.print_note:it.print_option_name),print_faces:it.print_faces,print_color_name:(it.print_color_name||(Array.isArray(it.print_color_names)?it.print_color_names[0]:null)),file:(it.file||it.file_name),file_mode:it.file_mode,material_name:it.material_name,custom:!!it.custom,custom_size:it.custom_size,custom_specs:it.custom_specs,
      /* 2026-12-27: المسار/الرابط الموقّع واختيار التصميم والملاحظات لازم يعدّوا من هنا —
         قبل كده كانوا بيتشالوا فيطلع سطر الملف بالاسم بس والتصميم «لم يُحدَّد بعد» */
      file_url:(it.file_url||it.signed_url||''),file_path:(it.file_path||''),signed_url:it.signed_url,
      design_choice:(it.design_choice||it.design),design_service:it.design_service,
      notes:(it.notes!=null?it.notes:it.note)};
  })});
}
function waLink(phone,text){
  const num=String(phone||WA_ORDER_NUM).replace(/\D/g,'')||WA_ORDER_NUM;
  /* سطر المصدر فوق الرسالة (src.js) — النص الأصلي بيتحط زي ما هو بعده بسطر فاضي.
     الرسائل القصيرة (زي كود QR «طلب SM-1234») مابيتحطهاش عشان الكود يفضل قصير. */
  let t=String(text||'');
  try{
    if(window.SM_SRC&&t&&t.length>40&&t.indexOf('المصدر: ')!==0) t=window.SM_SRC.wrap(t);
  }catch(e){}
  return 'https://wa.me/'+num+'?text='+encodeURIComponent(t);
}
/* QR بيترسم في اللحظة من نفس لينك الطلب — مش بيتخزن ولا بيتعاد استخدامه */
function qrInto(el,text){
  if(!el) return;
  el.innerHTML='';
  try{
    if(!window.qrcode){ el.textContent=''; return; }
    const q=window.qrcode(0,'M'); q.addData(String(text)); q.make();
    el.innerHTML=q.createSvgTag({cellSize:8,margin:4,scalable:true});
    const svg=el.querySelector('svg'); if(svg){ svg.setAttribute('width','264'); svg.setAttribute('height','264'); svg.style.display='block'; }
  }catch(e){ el.textContent=''; }
}
function copyText(t){
  try{ if(navigator.clipboard&&navigator.clipboard.writeText) return navigator.clipboard.writeText(t); }catch(e){}
  try{ const ta=document.createElement('textarea'); ta.value=t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); return Promise.resolve(); }catch(e){ return Promise.reject(e); }
}

/* كاش على العميل للطلبات اللي بتتكرر مع كل صفحة (إعدادات/أقسام) — بيقلل الـegress والـAPI */
function apiCached(url,ttl){
  ttl=ttl||90000;   /* شبكة أمان: أي تغيير من الإدارة يظهر في أقرب ٩٠ ثانية حتى لو الاشتراك اللحظي وقع */
  var k='sm_ac_'+url;
  try{ var c=JSON.parse(localStorage.getItem(k)||'null'); if(c&&c.t&&(Date.now()-c.t)<ttl) return Promise.resolve(c.v); }catch(e){}
  return api(url).then(function(v){
    try{ localStorage.setItem(k,JSON.stringify({t:Date.now(),v:v})); }catch(e){}
    return v;
  });
}
/* كتالوج ثابت: الموقع بيقرا المنتجات والأقسام وأنواع الطباعة والإعلانات من /data/catalog.json
   (ملف على الموقع نفسه، بيتولّد في البناء) بدل ما يسأل سوبابيز كل تحميل.
   سوبابيز تفضل للكتابة: الطلبات والحسابات والدعم والتقييمات. ولو الملف مش موجود، بنرجع لسوبابيز زي الأول. */
var _CAT=null, _CATQ=null;
function catalog(){
  if(_CAT) return Promise.resolve(_CAT);
  if(_CATQ) return _CATQ;
  /* no-cache: بنعيد التحقق بـETag كل مرة — لو الملف ما اتغيرش بيرجع 304 من غير جسم، ولو اتغير بييجي فورًا */
  _CATQ=fetch('/data/catalog.json',{cache:'no-cache'}).then(function(r){
    if(!r.ok) throw new Error('catalog '+r.status);
    return r.json();
  }).then(function(d){ _CAT=d||{}; return _CAT; }).catch(function(e){ _CATQ=null; throw e; });
  return _CATQ;
}
var _CATKEY={products:'products',product_groups:'groups',print_options:'print_options',ads:'ads',settings:'settings',categories:'categories',platforms:'platforms'};
function apiCat(path){
  var p=String(path||''), table=p.split('?')[0], key=(_CATKEY||{})[table];
  if(!key) return api(path);
  return catalog().then(function(c){
    var rows=(c&&c[key])||[];
    var q=p.indexOf('?')>=0?p.slice(p.indexOf('?')+1):'';
    if(table==='products'){
      var out=rows.filter(function(x){ return x&&!x.parent_id; });
      var gid=/group_id=eq\.([^&]+)/.exec(q);
      if(gid){ var g=decodeURIComponent(gid[1]); out=out.filter(function(x){ return (x.group_id||'')===g; }); }
      var lim=/[&?]limit=(\d+)/.exec('?'+q); if(lim) out=out.slice(0,Number(lim[1]));
      return out;
    }
    return rows;
  }).catch(function(){ return api(path); });
}

/* 2026-12-28: تحويل بنود الطلب المخزّن على السيرفر لشكل بنود السلة —
   أسعار السيرفر بتتكتب في tier_price وline_total (unit_price بيفضل فاضي في طلبات الموقع). */
function srvOrderItems(o){
  if(!o) return null;
  var list=Array.isArray(o.items)?o.items:(Array.isArray(o.order_items)?o.order_items:null);
  if(!list||!list.length) return null;
  return list.map(function(it){
    var q=Number(it.qty)||0;
    var lt=Number(it.line_total!=null?it.line_total:(it.total!=null?it.total:0));
    var pr=0;
    if(Number(it.unit_price)>0) pr=Number(it.unit_price);
    else if(Number(it.price)>0) pr=Number(it.price);
    else if(Number(it.tier_price)>0) pr=Number(it.tier_price);
    else if(q>0&&lt>0) pr=Math.round(lt/q*100)/100;
    return {name:(it.product_name||it.name),qty:q,unit:(it.qty_unit||it.unit),price:pr,per:1,
      print_on:!!it.print_on,print_note:(it.print_note||it.print_option_name||null),
      print_enabled:(it.print_enabled!==false),print_mode:(it.print_mode||null),
      material_name:it.material_name,size:it.size,notes:it.notes,
      custom:!!it.custom,custom_size:it.custom_size,custom_specs:it.custom_specs,file:(it.file||it.file_name||null)};
  });
}
window.SM_SRV_ITEMS=srvOrderItems;
window.SM={sb:sbClient,apiCat,tiersNorm,tierTotal,tierHit,tierFor,lineTotalOf,lotTotal,gName,apiCached,cartWaText,sizeSafe,priceLine,printLine,ltrRun,colorCount,colorBadge,swatchOf,fixSizes,orderText,waLink,qrInto,copyText,WA_ORDER_NUM,api,img,cover,setCovers,money,cur,optLab,priceOf,hasPrice,perOf,arCount,minsLine,catHref,CAT_SLUG,unitLabel,lotTotal,fbLead,card,header,contact,footer,setMeta,CATS,CAT_IMG,WA,WA_DISP,HOT_TEL,HOT_TEL_HREF,MAIL,SOCIAL,socialRow,ICON,G_REVIEWS,WAI,SB_URL,search,norm,loadIndex,esc,bdi,sizeSort,catbar,updateCartBadge,mountAds,loadAds,waHref,waText,setLang:function(l){ if(window.SM_I18N&&SM_I18N.remember){ SM_I18N.remember(l); location.reload(); return; } try{ localStorage.setItem('sm_lang',l); }catch(e){} location.reload(); }};

(function(){
  /* --- login dropdown --- */
  function accEl(){ return document.getElementById('smAcc'); }
  function closeAcc(){ var d=accEl(); if(!d) return; d.classList.remove('open');
    var b=d.querySelector('.acc-btn'); if(b) b.setAttribute('aria-expanded','false'); }
  function toggleAcc(b){ var d=accEl(); if(!d) return;
    var on=d.classList.toggle('open'); b.setAttribute('aria-expanded', on?'true':'false'); }
  document.addEventListener('click',function(e){
    var t=e.target; if(!t||!t.closest) return;
    var btn=t.closest('.acc-btn');
    /* 2026-12-28: الزائر بيشوف <a href="/gate.html#login"> — منع الافتراضي هنا كان بيمنع الانتقال
       فالزرار «مش بيدوس». القائمة بتتفتح للزرار بس، والرابط يمشي لحاله. */
    if(btn){ if(btn.tagName==='A'&&btn.getAttribute('href')) return; e.preventDefault(); toggleAcc(btn); return; }
    if(!t.closest('#smAcc')) closeAcc();
  });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'||e.key==='Esc') closeAcc(); });

  /* --- header search: our own products only --- */
  function wire(){
    var q=document.getElementById('smQ'); if(!q||q.dataset.wired) return;
    q.dataset.wired='1';
    var box=document.getElementById('smRes'), x=document.getElementById('smQx'), timer=0, last='';
    function hide(){ if(box){ box.hidden=true; box.innerHTML=''; } if(q) q.setAttribute('aria-expanded','false'); }
    function show(html){ if(!box) return; box.innerHTML=html; box.hidden=!html; q.setAttribute('aria-expanded',html?'true':'false'); }
    function run(force){
      var v=q.value.trim();
      if(x) x.hidden=!v;
      if(!v){ last=''; hide(); return; }
      if(!force && v===last) return;
      last=v;
      SM.search(v).then(function(res){
        if(q.value.trim()!==v) return;
        if(document.activeElement!==q) return;
        show(resultHTML(res));
      }).catch(function(){ if(document.activeElement===q) show('<div class="sres-empty"><b>تعذّر تحميل المنتجات حاليًا</b><span>يرجى المحاولة بعد قليل</span></div>'); });
    }
    q.addEventListener('input',function(){ clearTimeout(timer); timer=setTimeout(function(){run();},120); });
    q.addEventListener('focus',function(){ last=''; if(q.value.trim()) run(true); });
    q.addEventListener('keydown',function(e){
      if(e.key==='Enter'){ e.preventDefault();
        var v=q.value.trim(); if(!v) return;
        location.href='/search.html?q='+encodeURIComponent(v); }
      else if(e.key==='Escape'){ hide(); q.blur(); }
    });
    if(x) x.addEventListener('click',function(){ q.value=''; last=''; hide(); if(x) x.hidden=true; q.focus(); });
    document.addEventListener('click',function(e){ if(!e.target.closest||!e.target.closest('#smSearch')) hide(); });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',wire); else wire();
  try{ new MutationObserver(wire).observe(document.body,{childList:true,subtree:true}); }catch(e){}
  setTimeout(wire,400);
})();

/* ---- home ads card: the same ads the customer app shows (Supabase `ads` + public `ads` bucket) ---- */
var ARROW_NEXT='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4.5 7.5 12 15 19.5"/></svg>';
var ARROW_PREV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4.5 16.5 12 9 19.5"/></svg>';
/* 2026-12-28 (طلب المالك): الإعلانات بقت من الموقع نفسه بس — مفيش سوبابيز ومفيش GitHub.
   كل فتحة للرئيسية كانت بتسحب باندويدث من سوبابيز رغم إن الملفات موجودة على الموقع. */
function adIsVid(p){ return /\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(String(p||'')); }
function adLightName(p){ var s=String(p||'').trim(); return s? s.replace(/\.[^.\/]+$/,'')+(adIsVid(s)?'.mp4':'.webp') : ''; }
/* 2026-12-28: المصدر اللي بيشتغل فعلاً بييجي الأول (سوبابيز ثم مجلد الموقع)،
   والـCDN بيبقى احتياطي — كان بيبدأ بملف مش موجود فكل إعلان صورة بيدفع طلب فاشل قبل ما يرجع للاحتياطي */
function adMedia(p){ var c=adMediaChain(p); return c? c.split('|')[0] : null; }
function adMediaChain(p){
  var n=adLightName(p); if(!n) return '';
  var stem=n.replace(/\.[^.]+$/,''), ext=n.slice(stem.length);
  /* صور: w900 ← light ← العادي · فيديو: light ← العادي (مفيش نسخة w900 للفيديو).
     لو كلهم مش موجودين، smAdErr بيشيل السلايد — مفيش رجوع لأي مصدر خارجي. */
  var list = adIsVid(n) ? [stem+'-light'+ext, n] : [stem+'-w900'+ext, stem+'-light'+ext, n];
  return list.map(function(v){ return IMG_BASE+'ads/'+v; }).join('|');
}
window.smAdErr=function(el){
  var s=el.getAttribute('src')||'';
  var c=String(el.getAttribute('data-chain')||'').split('|').filter(Boolean);
  var i=c.indexOf(s), next=(i>=0?c[i+1]:'')||'';
  if(next){ el.setAttribute('src',next); if(el.tagName==='VIDEO'){ try{ el.load(); }catch(e){} } return; }
  /* خلصت السلسلة والملف مش موجود: السلايد بيتشال — العميل مايشوفش صورة مكسورة أبدًا */
  try{
    var sl=el.closest?el.closest('.ads'):null;
    if(sl&&sl.parentNode){
      var wasOn=sl.classList.contains('on');
      sl.parentNode.removeChild(sl);
      var box=document.querySelector('#smAds');
      if(wasOn&&box){
        var first=box.querySelector('.ads');
        if(first){ first.classList.add('on'); }
        else { box.hidden=true; box.innerHTML=''; }
      }
      var cnt=box?box.querySelectorAll('.ads').length:0;
      var dots=box?box.querySelector('.addots'):null;
      if(dots&&cnt<=1){ dots.style.display='none'; }
    }
  }catch(e){}
};
function adLink(a){
  var kind=String(a.click_kind||'').trim(), val=String(a.click_value||'').trim();
  if(!val||kind==='none') return '';
  if(kind==='family'){
    var parts=val.split('|'), cat=(parts[0]||'').trim(), gid=(parts[1]||'').trim();
    if(gid) return '/c/'+encodeURIComponent(gid);
    if(cat) return catHref(cat);
    return '';
  }
  if(kind==='product') return '/p/'+encodeURIComponent(val);
  return val;
}
function adArt(a){
  var s=String(a.site_media_path||'').trim();
  return s||String(a.media_path||'').trim();
}
function adKind(a){
  var s=String(a.site_media_path||'').trim();
  if(s){
    var k=String(a.site_media_kind||'').trim().toLowerCase();
    if(k) return k==='video'? 'video' : 'image';   /* image / animated (gif, webp) render in <img> */
    if(s!==String(a.media_path||'').trim()) return /\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(s)? 'video' : 'image';
  }
  return String(a.media_kind||'image').toLowerCase()==='video'? 'video' : 'image';
}
function adAlive(a){
  /* إعلان تجريبي/فحص مايتعرضش للعميل */
  if(/(^|\s)(تجرب|مسح|اختبار|test|qa)(\s|$)/i.test(String(a.title||''))) return false;
  var t=Date.now(), s=a.starts_at?Date.parse(a.starts_at):0, e=a.ends_at?Date.parse(a.ends_at):0;
  if(s&&isFinite(s)&&t<s) return false;
  if(e&&isFinite(e)&&t>e) return false;
  return true;
}
var adsLoaded=false;
function loadAds(){
  var el=document.getElementById('smAds');
  if(!el||adsLoaded) return;
  adsLoaded=true;
  apiCat('ads?select=*&status=eq.live&archived_at=is.null&order=sort.asc').then(function(rows){
    var list=(rows||[]).filter(adAlive).filter(function(a){ return adArt(a); });
    if(!list.length){ el.hidden=true; el.innerHTML=''; return; }
    mountAds(el,list);
  }).catch(function(){ el.hidden=true; });
}
function mountAds(el,list){
  var slides=list.map(function(a,i){
    var u=adMedia(adArt(a)), href=adLink(a);
    var chain=esc(adMediaChain(adArt(a)));
    var poster=String(a.poster_path||'').trim();
    var pAttr=poster? ' poster="'+esc(adMedia(poster))+'" data-chain="'+esc(adMediaChain(poster))+'" onerror="smAdErr(this)"' : '';
    var media = adKind(a)==='video'
      ? '<video src="'+esc(u)+'" data-chain="'+chain+'" onerror="smAdErr(this)"'+pAttr+' muted autoplay loop playsinline preload="'+((i===0)?'auto':'none')+'" disablepictureinpicture disableremoteplayback tabindex="-1" aria-hidden="true"></video>'
      : '<img src="'+esc(OPTIMG(u,900))+'" data-o="'+esc(u)+'" data-chain="'+chain+'" onerror="smImgErr(this)" alt="'+esc(a.title||'إعلان')+'" loading="'+((i===0)?'eager':'lazy')+'" decoding="async">';
    var inner = media + (href?'<span class="adcta">اعرف أكثر</span>':'');
    var cls='ads'+(i===0?' on':'');
    return href
      ? '<a class="'+cls+'" href="'+esc(href)+'">'+inner+'</a>'
      : '<div class="'+cls+'">'+inner+'</div>';
  }).join('');
  el.innerHTML='<div class="adsl">'+slides+'</div>'
    +'<button type="button" class="adarw ar-r" aria-label="الإعلان السابق">'+ARROW_PREV+'</button>'
    +'<button type="button" class="adarw ar-l" aria-label="الإعلان التالي">'+ARROW_NEXT+'</button>'
    +'<div class="addots">'+list.map(function(a,i){ return '<button type="button" class="addot'+(i===0?' on':'')+'" aria-label="إعلان '+(i+1)+'"></button>'; }).join('')+'</div>';
  el.hidden=false;

  var items=[].slice.call(el.querySelectorAll('.ads'));
  var dots=[].slice.call(el.querySelectorAll('.addot'));
  var videos=[].slice.call(el.querySelectorAll('video'));
  var idx=0, timer=0, paused=false, reduce=false, coarse=false;
  try{ reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  try{ coarse=window.matchMedia('(hover:none)').matches; }catch(e){}
  function wait(i){ var d=Number(list[i]&&list[i].duration_seconds); return (isFinite(d)&&d>0? d*1000 : 6000); }
  function slideOf(v){ return v&&v.closest? v.closest('.ads') : null; }
  function isOn(v){ var s=slideOf(v); return !!(s&&s.classList.contains('on')); }
  function armGesture(v){
    function once(){
      try{ v.muted=true; v.volume=0; var p=v.play(); if(p&&p.catch) p.catch(function(){}); }catch(e){}
      document.removeEventListener('pointerdown',once); document.removeEventListener('touchstart',once);
    }
    document.addEventListener('pointerdown',once,{passive:true});
    document.addEventListener('touchstart',once,{passive:true});
  }
  function playVid(v){
    if(!v) return;
    try{
      v.controls=false; v.muted=true; v.defaultMuted=true; v.loop=true; v.autoplay=true;
      try{ v.setAttribute('playsinline',''); v.playsInline=true; }catch(e){}
      var p=v.play();
      if(p&&p.catch) p.catch(function(){
        try{ v.muted=true; v.volume=0; }catch(e){}
        var p2=v.play();
        if(p2&&p2.catch) p2.catch(function(){ armGesture(v); });
      });
    }catch(e){}
  }
  function draw(){
    var prev=idx;
    items.forEach(function(s,i){
      s.classList.toggle('on',i===idx);
      s.classList.toggle('keep',i!==idx&&i===prev);
    });
    setTimeout(function(){ items.forEach(function(s){ if(!s.classList.contains('on')) s.classList.remove('keep'); }); },560);
    items.forEach(function(s,i){
      var v=s.querySelector('video'); if(!v) return;
      if(i===idx){ try{ if(v.readyState>0) v.currentTime=0; }catch(e){} playVid(v); }
      else { try{ v.pause(); }catch(e){} }
    });
    dots.forEach(function(d,i){ d.classList.toggle('on',i===idx); });
  }
  function stop(){ if(timer){ clearTimeout(timer); timer=0; } }
  function tick(){ stop(); if(reduce||paused||list.length<2) return;
    timer=setTimeout(function(){ go(idx+1); },wait(idx)); }
  /* never switch to a video slide before it has a frame to paint: the previous slide stays visible meanwhile */
  function go(n){
    var target=(n+list.length)%list.length;
    if(target===idx){ tick(); return; }
    var v=items[target].querySelector('video');
    if(v&&v.readyState<2){
      stop();
      var done=false;
      var onReady=function(){
        if(done) return; done=true;
        v.removeEventListener('loadeddata',onReady); v.removeEventListener('canplay',onReady);
        idx=target; draw(); tick();
      };
      v.addEventListener('loadeddata',onReady); v.addEventListener('canplay',onReady);
      try{ v.load(); }catch(e){}
      setTimeout(onReady,2500);
      return;
    }
    idx=target; draw(); tick();
  }
  function actVid(){ var s=items[idx]; return s? s.querySelector('video') : null; }
  function hold(){ paused=true; stop(); }
  function free(){ if(!paused) return; paused=false; tick(); }
  el.querySelector('.ar-l').addEventListener('click',function(e){ e.preventDefault(); go(idx+1); });
  el.querySelector('.ar-r').addEventListener('click',function(e){ e.preventDefault(); go(idx-1); });
  dots.forEach(function(d,i){ d.addEventListener('click',function(e){ e.preventDefault(); go(i); }); });
  if(!coarse){
    el.addEventListener('mouseenter',hold); el.addEventListener('mouseleave',free);
    el.addEventListener('focusin',hold); el.addEventListener('focusout',free);
  }
  var sx=0, sy=0, sw=false;
  el.addEventListener('touchstart',function(e){ var t=e.touches[0]; sx=t.clientX; sy=t.clientY; sw=true; hold(); },{passive:true});
  el.addEventListener('touchend',function(e){
    if(!sw) return; sw=false;
    var t=e.changedTouches[0], dx=t.clientX-sx, dy=t.clientY-sy;
    if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){ go(idx+(dx<0?1:-1)); }
    paused=false; tick();
  },{passive:true});
  videos.forEach(function(v){
    v.controls=false; v.muted=true; v.defaultMuted=true; v.loop=true;
    try{ v.preload='auto'; v.load(); }catch(e){}
    v.addEventListener('canplay',function(){ if(isOn(v)) playVid(v); });
    v.addEventListener('loadeddata',function(){ if(isOn(v)) playVid(v); });
    v.addEventListener('pause',function(){ if(!document.hidden && isOn(v)) setTimeout(function(){ playVid(v); },80); });
    v.addEventListener('click',function(e){ e.preventDefault(); e.stopPropagation(); });
  });
  document.addEventListener('visibilitychange',function(){
    if(document.hidden){ stop(); }
    else { playVid(actVid()); tick(); }
  });
  draw(); tick();
}

/* ---- category bar wiring: dropdowns, help menu, cart badge ---- */
(function(){
  function coarse(){ try{ return window.matchMedia('(hover:none)').matches; }catch(e){ return false; } }
  function all(){ return Array.prototype.slice.call(document.querySelectorAll('.cn-it')); }
  function closeAll(except){
    all().forEach(function(it){
      if(it===except||!it.classList.contains('open')) return;
      it.classList.remove('open');
      var h=it.querySelector('[aria-haspopup]'); if(h) h.setAttribute('aria-expanded','false');
    });
  }
  function openIt(it){
    if(!it) return;
    closeAll(it);
    it.classList.add('open');
    var h=it.querySelector('[aria-haspopup]'); if(h) h.setAttribute('aria-expanded','true');
    var pan=it.querySelector('.cn-pan');
    if(pan&&window.matchMedia('(max-width:860px)').matches){
      var bar=document.querySelector('.catbar');
      if(bar) pan.style.setProperty('--pan-top',Math.round(bar.getBoundingClientRect().bottom)+'px');
    }
  }
  function toggle(it){ if(it.classList.contains('open')) closeAll(null); else openIt(it); }
  function badge(){
    var n=cartCount();
    document.querySelectorAll('.cn-cart .cn-badge').forEach(function(b){
      var v=n>99?'99':String(n);
      if(b.textContent!==v) b.textContent=v;
      if(b.hidden===!!n) b.hidden=!n;
    });
  }
  function hydrate(){
    var bar=document.querySelector('.catbar');
    if(!bar||bar.dataset.ready) return;
    bar.dataset.ready='1';
    badge();
    loadIndex().then(function(d){
      var prods=(d.products||[]).filter(function(p){ return !p.parent_id; });
      var groups=d.groups||[];
      /* أي قسم رئيسي ملهوش ولا منتج واحد ميظهرش في التنقل ولا في الفوتر */
      var catOf={}; groups.forEach(function(g){ catOf[g.id]=g.cat; });
      var liveCats={}; prods.forEach(function(p){ var c=catOf[p.group_id]; if(c) liveCats[c]=1; });
      /* 2026-12-30: مفيش شيل لأقسام من الشريط هنا. الكود ده كان بيشيل أي قسم رئيسي
         ملوش ولا منتج واحد — فالفئة الجديدة اللي لسه من غير منتجات كانت بتختفي
         من التنقل في نفس التحميل. اللي بيتحكم في الظهور بقى هو categories.visible
         في الداتابيز (app.js CATS)، وصفحة القسم الفاضي بتقول «لسه بيتم تجهيزه». */
      bar.querySelectorAll('.cn-it[data-cat]').forEach(function(it){
        var pan=it.querySelector('.cn-pan');
        pan.innerHTML=panelHTML(it.dataset.cat,groups,prods);
        var secs=Array.prototype.slice.call(pan.querySelectorAll('.cn-sec'));
        function pick(sec){
          secs.forEach(function(s){ s.classList.toggle('sel',s===sec); });
          var box=pan.querySelector('.cn-sizes');
          if(box) box.innerHTML=sizesHTML(sec.dataset.g,groups,prods);
        }
        secs.forEach(function(s){
          s.addEventListener('mouseenter',function(){ pick(s); });
          s.addEventListener('focus',function(){ pick(s); });
        });
        if(secs[0]) pick(secs[0]);
      });
    }).catch(function(){
      bar.querySelectorAll('.cn-pan').forEach(function(p){ p.innerHTML='<div class="cn-hold">تعذر تحميل الأقسام — حدّث الصفحة.</div>'; });
    });
  }
  var closeTimer=0;
  function later(){ clearTimeout(closeTimer); closeTimer=setTimeout(function(){ closeAll(null); },420); }
  function now(){ clearTimeout(closeTimer); }
  document.addEventListener('mouseover',function(e){
    if(coarse()) return;
    var t=e.target; if(!t||!t.closest) return;
    var it=t.closest('.cn-it[data-cat]');
    if(it){ now(); if(!it.classList.contains('open')) openIt(it); }
  });
  document.addEventListener('mouseout',function(e){
    if(coarse()) return;
    var t=e.target; if(!t||!t.closest) return;
    var it=t.closest('.cn-it[data-cat]'); if(!it) return;
    if(e.relatedTarget&&it.contains(e.relatedTarget)) return;
    later();
  });
  document.addEventListener('click',function(e){
    var t=e.target; if(!t||!t.closest) return;
    var hb=t.closest('#smHelp [aria-haspopup]');
    if(hb){ e.preventDefault(); toggle(t.closest('.cn-it')); return; }
    var a=t.closest('.cn-it[data-cat] .cn-a');
    if(a&&coarse()&&e.detail!==0){ e.preventDefault(); toggle(a.closest('.cn-it')); return; }
    if(!t.closest('.cn-it')) closeAll(null);
    setTimeout(badge,40);
  });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'||e.key==='Esc'){ now(); closeAll(null); } });
  document.addEventListener('focusin',function(e){
    var t=e.target; if(!t||!t.closest) return;
    var it=t.closest('.cn-it[data-cat]');
    if(it&&!it.classList.contains('open')&&(!coarse()||t.matches(':focus-visible'))) openIt(it);
  });
  function boot(){ hydrate(); badge(); loadAds(); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
  setTimeout(boot,300); setTimeout(boot,900);
  try{ new MutationObserver(boot).observe(document.body,{childList:true,subtree:true}); }catch(e){}
})();


/* ================= theme (dark mode) + language placeholder — Dec 15 2026 ================= */
(function(){
  var KEY='smTheme';
  function rootEl(){ return document.documentElement; }
  /* عنوان أيقونة الوضع الليلي كان عربي في كل اللغات — بقى لكل لغة نصها، والنص الظاهر بيتقلب مع الوضع */
  var TTL={ar:['الوضع الليلي','الوضع النهاري','ليلي','نهاري'],
           en:['Dark mode','Light mode','Dark','Light'],
           fr:['Mode sombre','Mode clair','Sombre','Clair'],
           de:['Dunkelmodus','Hellmodus','Dunkel','Hell']};
  function uiLang(){ try{ var l=(window.SM_I18N&&SM_I18N.lang)?SM_I18N.lang():'ar'; return TTL[l]?l:'ar'; }catch(e){ return 'ar'; } }
  function sync(){
    var dark=rootEl().getAttribute('data-theme')==='dark', t=TTL[uiLang()];
    var b=document.getElementById('smTheme');
    if(!b) return;
    var full=dark?t[1]:t[0], cap=dark?t[3]:t[2];
    b.setAttribute('aria-pressed',dark?'true':'false');
    b.setAttribute('title',full); b.setAttribute('aria-label',full);
    var c=b.querySelector('.cn-t'); if(c&&c.textContent!==cap) c.textContent=cap;
  }
  function apply(t){
    if(t==='dark') rootEl().setAttribute('data-theme','dark'); else rootEl().removeAttribute('data-theme');
    sync();
    try{ var _r=document.getElementById('smRes'); if(_r){ _r.hidden=true; _r.innerHTML=''; } var _q=document.getElementById('smQ'); if(_q) _q.setAttribute('aria-expanded','false'); }catch(e){}
  }
  try{ apply(localStorage.getItem(KEY)==='dark'?'dark':'light'); }catch(e){ sync(); }
  function toast(msg){
    var d=document.querySelector('.sm-toast');
    if(!d){ d=document.createElement('div'); d.className='sm-toast'; d.setAttribute('role','status'); document.body.appendChild(d); }
    d.textContent=msg; d.classList.add('on');
    clearTimeout(d._t); d._t=setTimeout(function(){ d.classList.remove('on'); },2600);
  }
  document.addEventListener('click',function(e){
    var t=e.target; if(!t||!t.closest) return;
    if(t.closest('#smTheme')){
      var dark=rootEl().getAttribute('data-theme')==='dark';
      try{ localStorage.setItem(KEY,dark?'light':'dark'); }catch(err){}
      apply(dark?'light':'dark');
      return;
    }
    if(t.closest('#smLang')){
      var w=document.getElementById('smLangWrap');
      var on=w?w.classList.toggle('open'):false;
      var b=document.getElementById('smLang'); if(b) b.setAttribute('aria-expanded',on?'true':'false');
      return;
    }
    if(!t.closest('#smLangWrap')){ var w2=document.getElementById('smLangWrap'); if(w2&&w2.classList.contains('open')) w2.classList.remove('open'); }
    if(t.closest('.langit')){ setTimeout(sync,500); setTimeout(sync,1500); }
  });
  try{ new MutationObserver(sync).observe(document.body,{childList:true,subtree:true}); }catch(e){}
})();

/* ---- جرس الإشعارات في الهيدر: ردود الدعم وحالة الطلبات ---- */
(function(){
  var LAB={sent:'تم استلام الطلب',confirmed:'تم تأكيد السعر',progress:'تحت التنفيذ',ready:'جاهز للتسليم',shipping:'قيد الشحن',shipped:'تم الشحن',done:'تم التسليم',canceled:'ملغي',in_production:'تحت التنفيذ',delivered:'تم التسليم',cancelled:'ملغي',new:'جديد',pending:'قيد المتابعة',returned:'مرتجع',archived:'مؤرشف'};
  /* جسم الإشعار بنفس كلام المرجع (1.13.x) */
  function orderBody(st,updated){
    var d='';
    try{ d=updated?dtDate(updated):''; }catch(e){}
    if(st==='done'||st==='delivered') return 'تم التوصيل'+(d?(' — '+d):'')+'. شكراً لثقتك فينا.';
    if(st==='canceled'||st==='cancelled') return 'الطلب ملغي. إذا لم يكن ذلك متوقعًا فيرجى مراسلتنا من «الدعم والمساعدة».';
    if(st==='ready') return 'طلبك جاهز للتسليم.';
    if(st==='confirmed') return 'تم تأكيد السعر وبنبدأ التنفيذ.';
    if(st==='shipped') return 'طلبك اتشحن وبيوصل خلال أيام.';
    if(st==='shipping') return 'طلبك اتجهّز وبيتشحن — بنتابعه معاك.';
    if(st==='progress'||st==='in_production') return 'طلبك قيد التنفيذ حاليًا.';
    if(st==='pending'||st==='new') return 'طلبك قيد المتابعة مع فريقنا.';
    if(st==='returned') return 'الطلب رجع لنا — فريقنا هيتواصل معاك.';
    if(st==='archived') return 'الطلب اتأرشف.';
    return 'تم استلام طلبك وجارٍ مراجعته.';
  }
  function esc(t){ return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function when(ts){ return dtFull(ts); }
  function sess(){ try{ var x=(window.AUTH&&AUTH.sess)?AUTH.sess():null; if(x&&x.expires_at&&(Number(x.expires_at)*1000-Date.now()<60000)) return null; return x; }catch(e){ return null; } }
  function wrap(){ return document.getElementById('smNotif'); }
  function close(){ var w=wrap(); if(w) w.classList.remove('open'); var b=document.getElementById('smNotifBtn'); if(b) b.setAttribute('aria-expanded','false'); }
  /* البانل بيتثبّت تحت الجرس ومحسوب على قد الشاشة — مفيش خروج برّا الشاشة في RTL ولا LTR ولا على الموبايل */
  function place(){
    var p=document.getElementById('smNotifPanel'), b=document.getElementById('smNotifBtn');
    if(!p||!b) return;
    var vw=Math.max(240, window.innerWidth||document.documentElement.clientWidth||360);
    var vh=window.innerHeight||document.documentElement.clientHeight||640;
    var r=b.getBoundingClientRect();
    var w=Math.min(330, vw-24);
    var left=Math.round(r.left + r.width/2 - w/2);
    if(left < 12) left=12;
    if(left + w > vw-12) left=vw-12-w;
    var top=Math.round(r.bottom + 10);
    if(top + 160 > vh) top=Math.max(12, Math.round(r.top - 10 - Math.min(320, vh-80)));
    p.style.position='fixed';
    p.style.width=w+'px';
    p.style.maxWidth=(vw-24)+'px';
    p.style.left=left+'px';
    p.style.right='auto';
    p.style.top=top+'px';
    p.style.maxHeight=Math.max(160, vh-top-12)+'px';
    p.style.overflowY='auto';
    p.style.overflowX='hidden';
    p.style.boxSizing='border-box';
  }
  function open(){ var w=wrap(); if(w) w.classList.add('open'); var b=document.getElementById('smNotifBtn'); if(b) b.setAttribute('aria-expanded','true'); place(); var p=document.getElementById('smNotifPanel'); if(p&&!p.innerHTML.trim()) fill(p); }
  window.addEventListener('resize',function(){ var w=wrap(); if(w&&w.classList.contains('open')) place(); });
  window.addEventListener('scroll',function(){ var w=wrap(); if(w&&w.classList.contains('open')) place(); },{passive:true});
  async function liveSess(){
    try{ if(window.AUTH&&AUTH.ensure){ var x=await AUTH.ensure(); if(x&&x.access_token) return x; } }catch(e){}
    return sess();
  }
  function ago(ts){
    var t=Date.parse(ts)||0; if(!t) return '';
    var d=Date.now()-t;
    if(d<60000) return 'دلوقتي';
    if(d<3600000) return Math.floor(d/60000)+' دقيقة';
    if(d<86400000) return Math.floor(d/3600000)+' ساعة';
    if(d<604800000) return Math.floor(d/86400000)+' يوم';
    return dtFull(ts);
  }
  async function fill(target,opts){
    var p=target||document.getElementById('smNotifPanel'); if(!p) return;
    var s=await liveSess();
    if(!s||!s.access_token){
      p.innerHTML='<div style="font-size:13px;line-height:1.9">يرجى تسجيل الدخول لعرض ردود الدعم وحالة طلباتك.<div style="margin-top:10px"><a href="/gate.html#login" style="display:inline-block;background:linear-gradient(180deg,var(--or2),var(--or));color:#fff;border-radius:11px;padding:9px 16px;font-weight:800;font-size:13px">تسجيل الدخول</a></div></div>';
      return;
    }
    p.innerHTML='<div class="min" style="font-size:12.5px">جارٍ التحميل…</div>';
    var h={apikey:SB_KEY,Authorization:'Bearer '+s.access_token};
    var rep=[],ord=[];
    try{ var r1=await fetch(SB_URL+'/rest/v1/support_messages?select=body,created_at&sender=neq.customer&user_id=eq.'+s.user.id+'&order=created_at.desc&limit=5',{headers:h}); if(r1.ok) rep=await r1.json(); }catch(e){}
    try{ var r2=await fetch(SB_URL+'/rest/v1/orders?select=id,status,created_at,updated_at&user_id=eq.'+s.user.id+'&order=created_at.desc&limit=5',{headers:h}); if(r2.ok) ord=await r2.json(); }catch(e){}
    var bar='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0 0 8px"><b style="font-size:13px">الإشعارات</b><span style="display:flex;gap:10px;align-items:center"><a href="/notifications.html" style="font-size:12px;font-weight:800;color:var(--mut);text-decoration:none">كل الإشعارات</a><a href="/account.html#notifPrefs" style="font-size:12px;font-weight:800;color:var(--mut);text-decoration:none">تفضيلات</a><button type="button" id="smNotifAll" style="border:0;background:transparent;color:var(--ink-or);font-weight:900;font-size:12px;cursor:pointer;font-family:inherit;padding:2px 0">تحديد الكل كمقروء</button></div>';
    var h1='<div style="font-size:12px;font-weight:900;color:var(--mut);margin:2px 0 8px">ردود الدعم</div>';
    var b1=rep.length?rep.map(function(m){ return '<a href="/support.html#chat" style="display:block;padding:9px 10px;border-radius:11px;border:1px solid var(--line);margin-bottom:7px;text-decoration:none;color:inherit"><div style="font-size:13px;line-height:1.8">'+esc(String(m.body||'').slice(0,120))+'</div><div style="font-size:11px;color:var(--mut);margin-top:3px">'+ago(m.created_at)+'</div></a>'; }).join(''):'<div style="font-size:12.5px;color:var(--mut);margin-bottom:10px">لا توجد ردود جديدة.</div>';
    var h2='<div style="font-size:12px;font-weight:900;color:var(--mut);margin:12px 0 8px">طلباتك</div>';
    var b2=ord.length?ord.map(function(d){ return '<a href="/orders.html#'+encodeURIComponent(d.id)+'" style="display:block;padding:9px 10px;border-radius:11px;border:1px solid var(--line);margin-bottom:7px;text-decoration:none;color:inherit"><div style="display:flex;justify-content:space-between;gap:10px"><b style="font-size:13px">'+esc(d.id)+'</b><span style="font-size:12px;color:var(--ink-or);font-weight:800">'+esc(d.status_label||LAB[String(d.status||'').trim().toLowerCase()]||'قيد المتابعة')+'</span></div><div style="font-size:12.5px;line-height:1.8;margin-top:3px">'+esc(orderBody(d.status,d.updated_at))+'</div></a>'; }).join(''):'<div style="font-size:12.5px;color:var(--mut)">لا توجد طلبات بعد.</div>';
    p.innerHTML=((opts&&opts.bar===false)?'':bar)+h1+b1+h2+b2;
    var all=document.getElementById('smNotifAll');
    if(all) all.onclick=function(){ try{ if(window.SM&&window.SM.markNotifRead) window.SM.markNotifRead(); }catch(e){} fill(); };
    place();
  }
  try{ window.SM=window.SM||{}; window.SM.notifInto=function(el){ return fill(el,{bar:false}); }; }catch(e){}
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('#smNotifBtn');
    if(b){ e.preventDefault(); var w0=wrap(); if(w0&&w0.classList.contains('open')) close(); else open(); return; }
    var w2=wrap(); if(w2&&!e.target.closest('#smNotif')) close();
  });
})();
/* ---- badge on the support icon: a support reply that arrived while you are not in the chat ---- */
(function(){
  var SEEN='sm_sup_seen';
  function chatPage(){ return /chat\.html/.test(location.pathname); }
  function badge(n){
    var b=document.getElementById('smNotifBadge'); if(!b) return;
    if(n>0){ b.textContent=n>9?'9+':String(n); b.hidden=false; } else { b.hidden=true; }
  }
  window.SM.setHelpBadge=badge;
  var sbLoading=false;
  function withSb(cb){
    if(window.supabase) return cb();
    if(sbLoading) return; sbLoading=true;
    var s=document.createElement('script');
    s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js';
    s.onload=cb; document.head.appendChild(s);
  }
  function sess(){ try{ var x=(window.AUTH&&AUTH.sess)?AUTH.sess():null; if(x&&x.expires_at&&(Number(x.expires_at)*1000-Date.now()<60000)) return null; return x; }catch(e){ return null; } }
  function seen(){ try{ return localStorage.getItem(SEEN)||''; }catch(e){ return ''; } }
  /* البادج = ردود دعم لسه مقروءة عند السيرفر (read_by_customer) + طلبات اتغيرت حالتها بعد آخر فتح للجرس */
  function ordSeenKey(uid){ return 'sm_ord_seen_'+uid; }
  function count(cb){
    liveSess().then(function(s){ if(!s||!s.access_token){ cb(0); return; } countWith(s,cb); }).catch(function(){ cb(0); });
  }
  function countWith(s,cb){
    var h={apikey:SB_KEY,Authorization:'Bearer '+s.access_token};
    var ordSince=''; try{ ordSince=localStorage.getItem(ordSeenKey(s.user.id))||''; }catch(e){}
    var p1=fetch(SB_URL+'/rest/v1/support_messages?select=id&sender=eq.admin&read_by_customer=eq.false&user_id=eq.'+s.user.id+'&limit=50',{headers:h})
      .then(function(r){ return r.ok?r.json():[]; }).catch(function(){ return []; });
    var p2=ordSince?fetch(SB_URL+'/rest/v1/orders?select=id&user_id=eq.'+s.user.id+'&updated_at=gt.'+encodeURIComponent(ordSince)+'&limit=50',{headers:h})
      .then(function(r){ return r.ok?r.json():[]; }).catch(function(){ return []; }):Promise.resolve([]);
    Promise.all([p1,p2]).then(function(res){
      var n=(Array.isArray(res[0])?res[0].length:0)+(Array.isArray(res[1])?res[1].length:0);
      cb(n);
    }).catch(function(){ cb(0); });
  }
  /* فتح الجرس = مقروء: السيرفر بيعلم الردود مقروءة، وبنحفظ وقت آخر فتح للطلبات */
  window.SM.markNotifRead=function(){
    liveSess().then(function(s){
      if(!s||!s.access_token) return;
      try{
        fetch(SB_URL+'/rest/v1/rpc/support_mark_read',{method:'POST',
          headers:{apikey:SB_KEY,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body:'{}'}).catch(function(){});
      }catch(e){}
      try{ localStorage.setItem(ordSeenKey(s.user.id),new Date().toISOString()); }catch(e){}
      badge(0);
    }).catch(function(){});
  };
  function boot(){
    if(chatPage()){ try{ localStorage.setItem(SEEN,new Date().toISOString()); }catch(e){} badge(0); return; }
    var s=sess(); if(!s) return;
    count(badge);
    /* slow fallback sweep, the live socket is the fast path */
    setInterval(function(){ if(document.visibilityState!=='hidden') count(badge); },60000);
    withSb(function(){
      var c=null, ch=null, tries=0, tmr=null;
      function auth(){ var x=sess(); return (x&&x.access_token)||''; }
      function connect(){
        try{
          var tk=auth(); if(!tk) return;
          if(!c) c=sbClient();
          try{ if(c.realtime&&c.realtime.setAuth) c.realtime.setAuth(tk); }catch(e){}
          if(ch){ try{ c.removeChannel(ch); }catch(e){} ch=null; }
          ch=c.channel('sm-help-'+s.user.id+'-'+Date.now()).on('postgres_changes',{event:'INSERT',schema:'public',table:'support_messages',filter:'sender=neq.customer'},function(p){
            var n=p&&p.new?p.new:null; if(!n) return;
            if(String(n.sender)==='customer') return;
            count(badge);
          });
          ch.subscribe(function(st){
            if(st==='SUBSCRIBED'){ tries=0; return; }
            if(st==='CHANNEL_ERROR'||st==='TIMED_OUT'||st==='CLOSED'){ retry(); }
          });
        }catch(e){ retry(); }
      }
      function retry(){
        if(tmr) return;
        tries=Math.min(tries+1,6);
        tmr=setTimeout(function(){ tmr=null; connect(); },Math.min(30000,1500*Math.pow(2,tries-1)));
      }
      connect();
      /* a renewed access token has to reach the socket, or realtime drops it and the badge goes quiet */
      setInterval(function(){
        var x=sess(); if(!x||!x.access_token) return;
        try{ if(c&&c.realtime&&c.realtime.setAuth) c.realtime.setAuth(x.access_token); }catch(e){}
      },1200000);
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();

/* =====================================================================
   ربط الموقع بلوحة الإدارة / تطبيق الإدارة — 25 ديسمبر 2026
   ١) أرقام التواصل (واتساب + الخط الساخن) بقت من settings.store
      بدل ما تكون مكتوبة في الكود — نفس مصدر اللوحة والتطبيق.
   ٢) شعارات المنصات بقت من جدول platforms (نفس اللي بيتعدّل من
      «المنصات» في اللوحة/التطبيق) بدل ما تكون مكتوبة في الكود.
   مفيش أي تغيير في الشكل: نفس العناصر ونفس الترتيب ونفس الأيقونات.
   ===================================================================== */
function smDigits(x){ return String(x==null?'':x).replace(/[^\d]/g,''); }
function smWaIntl(d){ d=smDigits(d); if(!d) return ''; if(d.indexOf('20')===0) return d; if(d.charAt(0)==='0') return '20'+d.slice(1); return d; }
function smLocal(d){ d=smDigits(d); if(!d) return ''; if(d.charAt(0)==='0') return d; if(d.indexOf('20')===0) return '0'+d.slice(2); return d; }
function smTextSwap(root,from,to){
  if(!from||!to||from===to||!root) return;
  try{
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null), n, hits=[];
    while((n=w.nextNode())){ if(n.nodeValue&&n.nodeValue.indexOf(from)>=0) hits.push(n); }
    for(var i=0;i<hits.length;i++) hits[i].nodeValue=hits[i].nodeValue.split(from).join(to);
  }catch(e){}
}
function smApplyRemote(v){
  v=v||{};
  var newWa=smWaIntl(v.wa), newPh=smDigits(v.phone);
  var oldWaDisp=WA_DISP, oldHot=HOT_TEL;
  if(newWa && newWa!==WA){
    WA=newWa; WA_ORDER_NUM=newWa; WA_DISP=smLocal(newWa); WA_LINK='https://wa.me/'+newWa;
  }
  if(newPh && newPh!==smDigits(HOT_TEL)){
    HOT_TEL=smLocal(newPh); HOT_TEL_HREF='tel:+'+smWaIntl(newPh);
  }
  /* الروابط والأرقام الظاهرة في الهيدر/الفوتر/التواصل — من غير إعادة رسم
     (إعادة رسم الهيدر بتكسر مستمعات البحث والسلة) */
  try{
    var a=document.querySelectorAll('a[href^="https://wa.me/"]');
    for(var i=0;i<a.length;i++) a[i].setAttribute('href',a[i].getAttribute('href').replace(/^https:\/\/wa\.me\/\d+/, 'https://wa.me/'+WA));
    var t=document.querySelectorAll('a[href^="tel:"]');
    for(var j=0;j<t.length;j++) t[j].setAttribute('href',HOT_TEL_HREF);
  }catch(e){}
  smTextSwap(document.body,oldWaDisp,WA_DISP);
  smTextSwap(document.body,oldHot,HOT_TEL);
}
/* ---- المنصات: نفس مصدر الإدارة ---- */
(function(){
  var done=false;
  function svgFor(k){ try{ return (typeof SI!=='undefined'&&SI[k])?SI[k]:''; }catch(e){ return ''; } }
  /* 2026-12-29 (قرار المالك 24 ديسمبر): اسم صاحب التقييم = الاسم الأول بس، بدون ألقاب ولا اسم العيلة */
var SM_TITLE=/^(د\.?|أ\.?|ا\.?|م\.?|دكتور|دكتورة|مهندس|مهندسة|أستاذ|استاذ|dr\.?|mr\.?|mrs\.?|ms\.?|eng\.?|prof\.?)$/i;
function smFirstName(n){
  var s=String(n==null?'':n).trim().replace(/\s+/g,' ');
  if(!s) return '';
  var parts=s.split(' ');
  while(parts.length>1 && SM_TITLE.test(parts[0])) parts.shift();
  return parts[0]||s;
}
function nameFor(r,k){ var n=String(r&&r.name||''); if(n) return smFirstName(n)||n; try{ return SOCIAL_NAMES[k]||k; }catch(e){ return k; } }
  try{ window.smFirstName=smFirstName; }catch(e){}
  function paint(rows){
    if(!rows||!rows.length) return;
    var list=rows.filter(function(r){ return r&&r.url&&r.visible!==false; });
    if(!list.length) return;
    var html=list.map(function(r){
      var k=String(r.icon||r.id||''), n=nameFor(r,k), svg=svgFor(k);
      var esc2=function(x){ return String(x==null?'':x).replace(/[<>&"]/g,function(c){ return {'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]; }); };
      return '<a href="'+esc2(r.url)+'" aria-label="'+esc2(n)+'" title="'+esc2(n)+'" target="_blank" rel="noopener">'+(svg||esc2(n))+'</a>';
    }).join('');
    var els=document.querySelectorAll('.soc');
    for(var i=0;i<els.length;i++) els[i].innerHTML=html;
    done=true;
  }
  function load(){
    try{
      apiCat('platforms?select=id,name,url,icon,sort,visible&order=sort.asc')
        .then(function(rows){ return rows||null; })
        .then(function(rows){ paint(rows); })
        .catch(function(){});
    }catch(e){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',load);
  else load();
  /* لقطة تانية بعد ما الصفحات ترسم الفوتر/التواصل */
  setTimeout(function(){ if(!done) load(); },1200);
})();

/* ---- التحديث اللحظي للكتالوج: تعديل الإدارة (منتج/قسم) يظهر للعميل على طول ----
   بيسمع على products و product_groups، يمسح كاش sm_ac_* والـindex، ويعيد رسم الصفحة. */
(function(){
  var live=null, timer=null, last=0;
  function purge(){
    try{
      var kill=[];
      for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&k.indexOf('sm_ac_')===0) kill.push(k); }
      for(var j=0;j<kill.length;j++){ localStorage.removeItem(kill[j]); }
      sessionStorage.removeItem('smIdx');
    }catch(e){}
    try{ IDX=null; }catch(e){}
  }
  function catalogPage(){
    var p=location.pathname;
    return p==='/'||p===''||/^\/(p|c|cat|search)(\/|\.html)/.test(p);
  }
  function refresh(){
    purge();
    if(typeof window.__SM_REFRESH==='function'){ try{ window.__SM_REFRESH(); return; }catch(e){} }
    try{ document.dispatchEvent(new CustomEvent('sm:catalog')); }catch(e){}
    if(!catalogPage()) return;
    if(document.visibilityState==='hidden') return;
    var a=document.activeElement;
    if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;   /* مش بنقطع اللي بيكتب */
    /* 2026-12-27: مفيش reload تلقائي — عميل بيقرأ صفحة مش منطقي ترجع لأولها.
       بنحدّث اسم/سعر/صورة الكروت في نفس العناصر. */
    try{ refreshCards(); }catch(e){}
  }
  /* تحديث كروت المنتجات (رئيسية/قسم/أقسام) في مكانها من نفس الـindex */
  function refreshCards(){
    var cards=[].slice.call(document.querySelectorAll('.grid .p[data-pid]'));
    if(!cards.length) return;
    loadIndex().then(function(d){
      var by={}; ((d&&d.products)||[]).forEach(function(p){ by[p.id]=p; });
      cards.forEach(function(c){
        var p=by[c.getAttribute('data-pid')]; if(!p) return;
        var nmEl=c.querySelector('.nm'); if(nmEl) nmEl.innerHTML=bdi(pName(p));
        var prEl=c.querySelector('.pr');
        if(prEl) prEl.innerHTML=hasPrice(p)?('<b>'+money(priceOf(p))+' '+cur()+'</b><span>/ '+unitLabel(p)+'</span>'):'<b>حسب المقاس</b><span>— اطلب عرض سعر</span>';
        var mnEl=c.querySelector('.mins'); if(mnEl) mnEl.innerHTML=minsLine(p);
      });
    }).catch(function(){});
  }
  function schedule(){
    var now=Date.now(); if(now-last<800) return; last=now;
    clearTimeout(timer); timer=setTimeout(refresh,1500);
  }
  /* 2026-12-27: الصفحات العامة (منتج/قسم/رئيسية) مش بتحمّل SDK سوبابيز، فكان الاشتراك
     اللحظي عمره ما بيبدأ عليها — أي تعديل من اللوحة كان مستني بناء. بنحمّل الـSDK
     عند الحاجة وبعدها بنشترك. */
  var sdkLoading=false;
  function loadSdk(cb){
    if(window.supabase) return cb();
    if(sdkLoading) return; sdkLoading=true;
    var s=document.createElement('script');
    s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js';
    s.async=true;
    s.onload=function(){ sdkLoading=false; cb(); };
    s.onerror=function(){ sdkLoading=false; };
    document.head.appendChild(s);
  }
  function start(){
    try{
      if(live||typeof sbClient!=='function') return;
      if(!window.supabase){ loadSdk(start); return; }
      var c=sbClient(); if(!c) return;
      live=c.channel('sm-catalog-'+Date.now())
        .on('postgres_changes',{event:'*',schema:'public',table:'products'},schedule)
        .on('postgres_changes',{event:'*',schema:'public',table:'product_groups'},schedule)
        .subscribe();
    }catch(e){}
  }
  window.SM=window.SM||{};
  window.SM.purgeCatalogCache=purge;
  window.SM.liveCatalog=start;
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
})();

/* ---------- تقييمات المنتج (عرض بس) ----------
   2026-12-27: الصفحات الثابتة /p/<id>.html بتجيلها التقييمات من البناء (data-reviews="1").
   الصفحة الديناميكية product.html بتجيبها هنا من نفس العرض العام sm_reviews_public.
   مفيش أي كتابة تقييم من الموقع. */
(function(){
  var STAR='M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.8z';
  var SM_MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function smDate(v){
    try{ var d=new Date(v); if(isNaN(d.getTime())) return String(v||'').slice(0,10);
      return d.getDate()+' '+SM_MONTHS[d.getMonth()]+' '+d.getFullYear(); }catch(e){ return String(v||'').slice(0,10); }
  }
  function pid(){
    try{
      var m=location.pathname.match(/\/p\/([^\/]+?)(?:\.html)?$/);
      if(m) return decodeURIComponent(m[1]);
      var q=new URLSearchParams(location.search);
      return q.get('id')||q.get('pid')||q.get('p')||null;
    }catch(e){ return null; }
  }
  function esc(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function stars(v){ var full=Math.floor(Number(v||0)+0.001),o=''; for(var i=1;i<=5;i++){ o+='<svg viewBox="0 0 24 24" stroke-linejoin="round" stroke-linecap="round"'+(i<=full?' class="on"':'')+'><path d="'+STAR+'"/></svg>'; } return '<div class="stars" aria-hidden="true">'+o+'</div>'; }
  /* 2026-12-27: فورم «اكتب تقييمك» — للعميل المسجّل بس؛ الزائر بيشوف التقييمات من غير أي زرار */
  function signedIn(){ try{ return !!(window.AUTH&&AUTH.sess&&AUTH.sess()); }catch(e){ return false; } }
  var PICKED=0, SENDING=false;
  function formHtml(){
    return '<div class="revform" id="revForm">'
      +'<h3 style="margin-top:18px">اكتب تقييمك</h3>'
      +'<div id="revStars" style="display:flex;gap:6px;margin:8px 0 10px" role="radiogroup" aria-label="تقييم بالنجوم">'
      +[1,2,3,4,5].map(function(i){ return '<button type="button" data-st="'+i+'" aria-label="'+i+' من ٥" style="background:none;border:0;padding:0;cursor:pointer;font-size:26px;line-height:1;color:'+(i<=PICKED?'#C24E00':'#D8D2C8')+'">★</button>'; }).join('')
      +'</div>'
      +'<textarea id="revBody" rows="3" maxlength="600" placeholder="اكتب تجربتك مع المنتج (اختياري)" style="width:100%;border:1.5px solid var(--line);border-radius:12px;padding:10px 12px;font-family:inherit;font-size:13px;background:var(--card);color:var(--ink);resize:vertical"></textarea>'
      +'<div id="revMsg" style="font-size:12.5px;font-weight:800;margin-top:8px;display:none"></div>'
      +'<button type="button" id="revSend" style="margin-top:10px;background:var(--or);color:#fff;border:0;border-radius:12px;padding:11px 20px;font-family:inherit;font-weight:900;cursor:pointer">أرسل التقييم</button>'
      +'</div>';
  }
  /* 2026-12-28: الزائر ميشوفش فورم التقييم — يشوف دعوة لتسجيل الدخول (الـRPC مفتوح للمسجّلين بس) */
  function guestHtml(){
    return '<div class="revguest" style="margin-top:12px;font-size:13px;color:var(--mut)">'
      +'سجّل دخولك أولاً لتكتب تقييماً — '
      +'<a href="/gate.html#login" style="color:var(--ink-or);font-weight:800">تسجيل الدخول</a></div>';
  }
  function bindForm(){
    var box=document.getElementById('revStars'), btn=document.getElementById('revSend');
    if(box&&!box.getAttribute('data-bound')){
      box.setAttribute('data-bound','1');
      box.addEventListener('click',function(e){
        var b=e.target.closest('[data-st]'); if(!b) return;
        PICKED=Number(b.getAttribute('data-st'))||0;
        [].forEach.call(box.children,function(c){ c.style.color=(Number(c.getAttribute('data-st'))<=PICKED)?'#C24E00':'#D8D2C8'; });
      });
    }
    if(btn&&!btn.getAttribute('data-bound')){
      btn.setAttribute('data-bound','1');
      btn.addEventListener('click',submit);
    }
  }
  function msg(t,ok){
    var m=document.getElementById('revMsg'); if(!m) return;
    m.style.display=''; m.style.color=ok?'var(--ok)':'var(--err)'; m.textContent=t;
  }
  async function submit(){
    if(SENDING) return;
    if(!PICKED){ msg('اختر عدد النجوم الأول.'); return; }
    var bodyEl=document.getElementById('revBody');
    var body=bodyEl?String(bodyEl.value||'').trim():'';
    var id=pid(); if(!id){ msg('مش قادرين نحدد المنتج — حدّث الصفحة ويرجى المحاولة مرة أخرى.'); return; }
    SENDING=true;
    var btn=document.getElementById('revSend'); if(btn){ btn.disabled=true; btn.style.opacity='.6'; }
    try{
      await AUTH.rpc('sm_review_add',{p_product:id,p_stars:PICKED,p_body:body});
      msg('تم تسجيل تقييمك — شكرًا لك.',true);
      PICKED=0; if(bodyEl) bodyEl.value='';
      var stars=document.getElementById('revStars');
      if(stars) [].forEach.call(stars.children,function(c){ c.style.color='#D8D2C8'; });
      setTimeout(function(){ try{ document.getElementById('revs').setAttribute('data-reviews',''); start(); }catch(e){} },600);
    }catch(e){
      var t=String((e&&e.message)||'');
      /* 2026-12-27: التقييم مالوش علاقة بالطلب — أي عميل مسجّل يقيّم أي منتج */
      if(/42501|permission denied|سجّل|session|NOT_SIGNED|jwt|row-level security/i.test(t)) msg('سجّل دخولك أولاً لتكتب تقييماً — من صفحة تسجيل الدخول.');
      else msg('تعذّر تسجيل التقييم حاليًا — يرجى المحاولة بعد قليل.');
    }finally{
      SENDING=false;
      if(btn){ btn.disabled=false; btn.style.opacity='1'; }
    }
  }
  function render(revs){
    var box=document.getElementById('revs'); if(!box) return;
    var n=revs.length, sum=0; revs.forEach(function(r){ sum+=Number(r.rating||0); });
    var avg=n?Math.round(sum/n*10)/10:0;
    var items='';
    revs.slice(0,5).forEach(function(r){
      items+='<div class="rit"><div class="rh"><b>'+esc(smFirstName(r.customer_name)||'عميل شومصر')+'</b><span>'+esc(smDate(r.created_at))+'</span></div>'
        + stars(r.rating) + (r.body?'<p>'+esc(r.body)+'</p>':'') + '</div>';
    });
    box.innerHTML='<h3>تقييمات المنتج</h3>'
      +(n?('<div class="rsum"><b class="ravg">'+avg+'</b>'+stars(avg)+'<span class="rcnt">'+n+' تقييم</span></div><div class="rlist">'+items+'</div>')
           :'<div class="min" style="font-size:13px;color:var(--mut)">لا توجد تقييمات لهذا المنتج بعد — كن أول من يقيّمه.</div>')
      +(signedIn()?formHtml():guestHtml());
    bindForm();
    box.setAttribute('data-reviews','1');
    box.hidden=false;
    try{ if(window.SM_placeReviews) window.SM_placeReviews(); }catch(e){}
    try{ if(window.SM_I18N&&SM_I18N.refresh) SM_I18N.refresh(); }catch(e){}
  }
  function start(){
    var box=document.getElementById('revs');
    if(!box||box.getAttribute('data-reviews')==='1') return;
    var id=pid(); if(!id) return;
    fetch(SB_URL+'/rest/v1/sm_reviews_public?select=id,product_id,rating,body,created_at,customer_name&product_id=eq.'+encodeURIComponent(id)+'&order=created_at.desc',
          {headers:{'apikey':SB_KEY,'Authorization':'Bearer '+SB_KEY}})
      .then(function(r){ return r.ok?r.json():[]; })
      .then(function(rows){ render(rows||[]); })
      .catch(function(){});
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
})();

/* 2026-12-27: الهيدر الثابت طوله بيتغيّر (بحث + شريط أقسام + زرار إعلان)، وطول ثابت في CSS
   كان بيخلّي عنوان الصفحة يتقطع تحته أو يسيب فراغ كبير. بنقيس الطول الحقيقي ونحطه في --hdr
   عشان أي قفزة لـ#anchor (scroll-padding-top) تسيب مسافة مريحة تحت الهيدر. */
(function(){
  function syncHdr(){
    try{
      var hd=document.getElementById('hd'); if(!hd) return;
      var h=Math.round(hd.getBoundingClientRect().height);
      if(h>0) document.documentElement.style.setProperty('--hdr',h+'px');
    }catch(e){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',syncHdr); else syncHdr();
  window.addEventListener('load',syncHdr);
  window.addEventListener('resize',syncHdr);
  window.addEventListener('orientationchange',syncHdr);
})();

/* 2026-12-27: مكان التقييمات (قرار المالك): بعد «أضف للسلة» وقبل «منتجات مشابهة» — بره كارت المنتج،
   بنفس عرض وحجم بلوك «منتجات مشابهة».
   2026-12-28: البلوك ده بقى بيمسك تقييمات المنتج (#revs) بس. «آراء عملائنا على فيسبوك» (#smrev)
   ساكنة في مكانها في الـHTML بعد «منتجات مماثلة» — كان سكربت تاني بيحرّكها للعكس كل ٧٠٠ms،
   والاتنين كانوا بيتخانقوا فالصفحة تهتز والشريط السفلي يظهر ويختفي. صاحب واحد بس للترتيب. */
(function(){
  var tries=0, quiet=0, iv=null;
  function place(){
    var sm=document.getElementById('smrev'), rv=document.getElementById('revs'), sim=document.getElementById('simWrap');
    if(!sm) return false;
    var host=(sim&&sim.parentNode)?sim.parentNode:(document.querySelector('main.wrap')||document.body);
    var ref=sim||null, changed=false;
    function move(node,before){
      if(!node) return;
      if(before){
        if(node.parentElement!==before.parentElement || node.nextElementSibling!==before){ before.parentNode.insertBefore(node,before); changed=true; }
      }else if(node.parentElement!==host){ host.appendChild(node); changed=true; }
    }
    if(rv && rv.getAttribute('data-reviews')==='1'){
      if(rv.hidden) rv.hidden=false;
      if(ref){ move(rv,ref); } else { move(rv,null); }
    }
    return changed;
  }
  window.SM_placeReviews=function(){ quiet=0; place(); };
  function tick(){
    tries++;
    if(place()){ quiet=0; } else if(++quiet>=4){ if(iv) clearInterval(iv); return; }
    if(tries>120 && iv){ clearInterval(iv); }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',tick); else tick();
  iv=setInterval(tick,250);
  window.addEventListener('load',function(){ quiet=0; tick(); });
})();
