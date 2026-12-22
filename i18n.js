/* ShowMasr site translation layer — talks to the shared /functions/v1/translate edge function.
   Source language is Arabic; everything except ads/videos ([data-notr]) is translated in place. */
(function(){
const SB_URL='https://lxurfcqzxcszkodlatls.supabase.co';
const SB_KEY='sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
const FN=SB_URL+'/functions/v1/translate';
const LANGS=[['ar','العربية'],['en','English'],['fr','Français'],['de','Deutsch']];
/* ---------- قاموس الترجمة المعتمد (مكتوب بإيد، مش ترجمة آلية) ----------
   كل مفتاح = النص العربي زي ما هو في الصفحة، والقيمة فيها en/fr/de.
   أي مفتاح ناقص في لغة بيرجع للعربي. */
const DICT={"الرئيسية": {"en": "Home"}, "السلة": {"en": "Cart"}, "حسابي": {"en": "My account"}, "طلباتي": {"en": "My orders"}, "الدعم": {"en": "Support"}, "تسجيل الدخول": {"en": "Sign in"}, "تسجيل الخروج": {"en": "Log out"}, "المدونة": {"en": "Blog"}, "تتبع الطلب": {"en": "Track order"}, "كل الأقسام": {"en": "All categories"}, "شوف المزيد": {"en": "See more"}, "جارٍ التحميل…": {"en": "Loading…"}, "إرسال": {"en": "Send"}, "بحث": {"en": "Search"}, "نتايج البحث": {"en": "Search results"}, "الليلي": {"en": "Dark mode"}, "اللغة": {"en": "Language"}, "حمّل التطبيق": {"en": "Download the app"}, "اطلب على واتساب": {"en": "Order on WhatsApp"}, "المساعدة": {"en": "Help"}, "الإشعارات": {"en": "Notifications"}, "سلة التسوق": {"en": "Cart"}, "تواصل معنا": {"en": "Contact us"}, "مركز المساعدة": {"en": "Help center"}, "الخصوصية": {"en": "Privacy"}, "الشروط": {"en": "Terms"}, "روابط مفيدة": {"en": "Useful links"}, "تابعنا": {"en": "Follow us"}, "مطابع - بوكسات كرتون - علب تغليف - شنط كرافت - شنط كوشيه - شنط زيبر - أكياس تغليف - استيكرات لوجو - كروت شخصية - فلايرات - بروشورات - رول أب - أكواب مطبوعة - علب هدايا - طباعة أوفست - دعاية وإعلان - شومصر": {"en": "Printing - carton boxes - gift boxes - kraft bags - couché bags - zipper bags - packaging bags - logo stickers - business cards - flyers - brochures - roll-up banners - printed cups - gift boxes - offset printing - advertising - ShowMasr"}, "شومصر": {"en": "ShowMasr"}, "تغليف": {"en": "Packaging"}, "طباعة": {"en": "Printing"}, "دعاية": {"en": "Advertising"}, "بوكسات": {"en": "Boxes"}, "شنط كرافت": {"en": "Kraft bags"}, "استيكرات": {"en": "Stickers"}, "كروت ديجيتال": {"en": "Digital cards"}, "فلايرات": {"en": "Flyers"}, "ورق زبدة": {"en": "Butter paper"}, "تيكت": {"en": "Ticket"}, "تغليف · طباعة · دعاية": {"en": "Packaging · Printing · Advertising"}, "كل حقوق النشر محفوظة": {"en": "All rights reserved"}, "بيانات الطلب": {"en": "Order details"}, "الاسم": {"en": "Name"}, "رقم واتساب للتواصل": {"en": "WhatsApp number"}, "(إجباري)": {"en": "(required)"}, "المحافظة": {"en": "Governorate"}, "اختار المحافظة": {"en": "Select governorate"}, "المنطقة": {"en": "Area"}, "الشارع": {"en": "Street"}, "رقم العمارة / الدور (اختياري)": {"en": "Building no. / floor (optional)"}, "ابعت الطلب": {"en": "Place order"}, "كمّل الطلب على واتساب": {"en": "Continue on WhatsApp"}, "انسخ نص الطلب": {"en": "Copy order text"}, "تابع طلبك": {"en": "Track your order"}, "رقم الطلب": {"en": "Order number"}, "سجّل دخول عشان تكمّل طلبك": {"en": "Sign in to complete your order"}, "سلتك هتفضل زي ما هي — سجّل دخول وارجع كمّل في ثانية.": {"en": "Your cart stays as it is — sign in and finish in a second."}, "طلبك اتسجل ✓ — لسه محتاج تكمّله على واتساب": {"en": "Your order is saved ✓ — finish it on WhatsApp"}, "الطلب مش مؤكد غير لما تبعته على واتساب": {"en": "Your order is only confirmed once you send it on WhatsApp"}, "ابعت الطلب على واتساب": {"en": "Send the order on WhatsApp"}, "ابعت كود الطلب على واتساب (من غير QR)": {"en": "Send the order code on WhatsApp (no QR)"}, "بتبعت رسالة فيها كود الطلب بس — تشتغل من أي جهاز أو تاب.": {"en": "Sends a message with the order code only — works from any device or tablet."}, "كل طلباتي في حسابي": {"en": "All my orders in my account"}, "بياناتك، عنوانك، كلمة السر، وطلباتك — كلها في مكان واحد.": {"en": "Your details, address, password and orders — all in one place."}, "سلة شومصر — راجع طلبك وكمياته قبل ما تبعته.": {"en": "Your ShowMasr cart — review your order and quantities before sending."}, "السعر المعروض للوحدة الساده. الطباعة والتصميم والتوصيل بيتأكدوا مع فريق المبيعات على واتساب قبل التنفيذ.": {"en": "The price shown is for the plain unit. Printing, design and delivery are confirmed with our sales team on WhatsApp before production."}, "من غير حساب: بنسجّل طلبك الأول (بياخد رقم طلب ويظهر عندنا في الطلبات) وبعدها بنفتح واتساب بنفس التفاصيل.": {"en": "Without an account: we save your order first (it gets an order number and appears in our orders) and then open WhatsApp with the same details."}, "المقاسات": {"en": "Sizes"}, "الكمية": {"en": "Quantity"}, "القسم": {"en": "Category"}, "المقاس": {"en": "Size"}, "الخامة / اللون": {"en": "Material / colour"}, "وحدة البيع": {"en": "Selling unit"}, "أقل كمية": {"en": "Minimum order"}, "حد الطباعة": {"en": "Print minimum"}, "الإجمالي التقديري": {"en": "Estimated total"}, "حسب المقاس": {"en": "By size"}, "ارفع ملف التصميم": {"en": "Upload your design file"}, "الطباعة بتبدأ من": {"en": "Printing starts from"}, "عايز أطلب": {"en": "I want to order"}, "منتجات مشابهة": {"en": "Similar products"}, "التقييمات": {"en": "Reviews"}, "مفيش تقييمات لسه": {"en": "No reviews yet"}, "عايز أعرف": {"en": "I want to know"}, "أقل": {"en": "Min"}, "أكتر": {"en": "Max"}, "مقاس أو شكل مخصوص": {"en": "Custom size or shape"}, "الطباعة": {"en": "Printing"}, "لوجو لون واحد وجه واحد": {"en": "One-colour logo, one side"}, "طباعة ديجيتال ألوان كاملة": {"en": "Digital print, full colour"}, "الشحن داخل مصر. تكلفة الشحن بتتحسب حسب الحجم والوزن والكمية، وبتتحدد وقت تجهيز الطلب.": {"en": "Shipping inside Egypt. The cost depends on size, weight and quantity, and is confirmed when the order is prepared."}, "كمّل بياناتك عشان نسجّل طلبك": {"en": "Complete your details so we can save your order"}, "اكتب الاسم بالكامل.": {"en": "Enter your full name."}, "رقم الواتساب لازم 11 رقم ويبدأ بـ01 — زي 01012345678": {"en": "The WhatsApp number must be 11 digits and start with 01 — e.g. 01012345678"}, "اكتب العنوان (محافظة — منطقة — شارع).": {"en": "Enter the address (governorate — area — street)."}, "بنسجّل الطلب…": {"en": "Saving your order…"}, "مفيش رقم طلب": {"en": "No order number returned"}, "رقم الواتساب مش صحيح.": {"en": "The WhatsApp number is not valid."}, "اكتب العنوان.": {"en": "Enter the address."}, "اكتب الاسم.": {"en": "Enter your name."}, "محاولات كتير من الرقم ده — استنى دقيقة وجرب تاني.": {"en": "Too many attempts from this number — wait a minute and try again."}, "مش قادرين نسجّل الطلب دلوقتي — جرّب تاني بعد لحظة.": {"en": "We can't save the order right now — try again in a moment."}, "عنوان التوصيل": {"en": "Delivery address"}, "التوصيل": {"en": "Delivery"}, "تتبع طلبك": {"en": "Track your order"}, "بنفس رقم الطلب ورقم الموبايل": {"en": "With your order number and mobile number"}, "رقم الموبايل": {"en": "Mobile number"}, "اعرض حالة الطلب": {"en": "Show order status"}, "اتسجل ووصل لفريق شومصر": {"en": "Received by our team"}, "اتأكد": {"en": "Confirmed"}, "تحت التنفيذ": {"en": "In production"}, "جاهز": {"en": "Ready"}, "جاهز للتسليم": {"en": "Ready for delivery"}, "اتشحن": {"en": "Shipped"}, "اتسلّم": {"en": "Delivered"}, "ملغي": {"en": "Cancelled"}, "جديد": {"en": "New"}, "قيد المتابعة": {"en": "In progress"}, "تم تأكيد السعر": {"en": "Price confirmed"}, "تم التسليم": {"en": "Delivered"}, "الحالة": {"en": "Status"}, "تاريخ الطلب": {"en": "Order date"}, "البنود": {"en": "Items"}, "إجمالي البنود:": {"en": "Items total:"}, "الإجمالي:": {"en": "Total:"}, "بندور على الطلب…": {"en": "Looking up your order…"}, "تعذر الاتصال. جرّب تاني.": {"en": "Connection failed. Try again."}, "كلمة السر": {"en": "Password"}, "دخول": {"en": "Sign in"}, "معندكش حساب؟": {"en": "No account yet?"}, "اعمل حساب جديد": {"en": "Create an account"}, "نسيت كلمة السر؟": {"en": "Forgot your password?"}, "الموبايل أو الإيميل أو اسم المستخدم": {"en": "Mobile, email or username"}, "الموبايل": {"en": "Mobile"}, "الإيميل (إجباري)": {"en": "Email (required)"}, "اسم المستخدم (اختياري)": {"en": "Username (optional)"}, "كلمة السر (6 حروف أو أكتر)": {"en": "Password (6 characters or more)"}, "إنشاء الحساب": {"en": "Create account"}, "عندك حساب؟": {"en": "Already have an account?"}, "حساب جديد": {"en": "New account"}, "الإيميل": {"en": "Email"}, "بياناتي": {"en": "My details"}, "اسم المستخدم": {"en": "Username"}, "إضافة بريد": {"en": "Add email"}, "طلباتك": {"en": "Your orders"}, "عنوانك": {"en": "Your address"}, "بريدك": {"en": "Your email"}, "حفظ العنوان": {"en": "Save address"}, "رقم العمارة": {"en": "Building no."}, "الدور": {"en": "Floor"}, "الشقة": {"en": "Apartment"}, "علامة مميزة": {"en": "Landmark"}, "أو حط الكود اللي في الرسالة:": {"en": "Or enter the code from the message:"}, "تأكيد البريد": {"en": "Confirm email"}, "ابعتلي رسالة التأكيد": {"en": "Send me the confirmation email"}, "تحققت — حدّث الحالة": {"en": "Verified — refresh status"}, "بنجيب طلباتك…": {"en": "Loading your orders…"}, "كل الطلبات والتفاصيل ←": {"en": "All orders and details →"}, "مسجل دخول": {"en": "Signed in"}, "المنتجات": {"en": "Products"}, "التصميم": {"en": "Design"}, "الشحن": {"en": "Shipping"}, "استلام من المكتب": {"en": "Pick up from office"}, "شركة الشحن": {"en": "Courier"}, "عربية نقل": {"en": "Transport truck"}, "· من غير طباعة": {"en": "· No printing"}, "مفيش بنود مسجلة": {"en": "No items recorded"}, "الدعم والتذاكر": {"en": "Support and tickets"}, "شكوى أو طلب — وتتابع رد الفريق من هنا": {"en": "A complaint or a request — follow our reply from here"}, "افتح تذكرة جديدة": {"en": "Open a new ticket"}, "طلب": {"en": "Request"}, "شكوى": {"en": "Complaint"}, "افتح التذكرة": {"en": "Open the ticket"}, "مقفولة": {"en": "Closed"}, "مفتوحة": {"en": "Open"}, "إنت": {"en": "You"}, "قيّم الخدمة": {"en": "Rate the service"}, "المشكلة اتحلت": {"en": "The issue was resolved"}, "إرسال التقييم": {"en": "Submit rating"}, "اكتب رسالتك الأول": {"en": "Write your message first"}, "بيتبعت…": {"en": "Sending…"}, "ملاحظة (اختياري)": {"en": "Note (optional)"}, "مفيش رسايل لسه.": {"en": "No messages yet."}, "اختار عدد النجوم الأول": {"en": "Choose the number of stars first"}, "شكرًا — تقييمك اتسجل.": {"en": "Thank you — your rating was saved."}, "سجّل دخول الأول": {"en": "Sign in first"}, "ترتيب المتجر": {"en": "Sort"}, "ترتيب المنتجات": {"en": "Sort products"}, "الأحدث": {"en": "Newest"}, "الأقل سعرًا": {"en": "Lowest price"}, "الأعلى سعرًا": {"en": "Highest price"}, "الأكثر صلة": {"en": "Most relevant"}, "كل المقاسات": {"en": "All sizes"}, "منتج واحد": {"en": "1 product"}, "القاهرة": {"en": "Cairo"}, "الجيزة": {"en": "Giza"}, "الإسكندرية": {"en": "Alexandria"}, "القليوبية": {"en": "Qalyubia"}, "الشرقية": {"en": "Sharqia"}, "الدقهلية": {"en": "Dakahlia"}, "البحيرة": {"en": "Beheira"}, "المنوفية": {"en": "Menoufia"}, "الغربية": {"en": "Gharbia"}, "كفر الشيخ": {"en": "Kafr El Sheikh"}, "دمياط": {"en": "Damietta"}, "بورسعيد": {"en": "Port Said"}, "الإسماعيلية": {"en": "Ismailia"}, "السويس": {"en": "Suez"}, "شمال سيناء": {"en": "North Sinai"}, "جنوب سيناء": {"en": "South Sinai"}, "بني سويف": {"en": "Beni Suef"}, "الفيوم": {"en": "Fayoum"}, "المنيا": {"en": "Minya"}, "أسيوط": {"en": "Assiut"}, "سوهاج": {"en": "Sohag"}, "قنا": {"en": "Qena"}, "الأقصر": {"en": "Luxor"}, "أسوان": {"en": "Aswan"}, "البحر الأحمر": {"en": "Red Sea"}, "الوادي الجديد": {"en": "New Valley"}, "مطروح": {"en": "Matrouh"}, "شبرا الخيمة": {"en": "Shubra El Kheima"}};
function dictGet(src,L){ const e=DICT[src]; return e&&e[L]?e[L]:''; }
const SK='sm_lang', CACHE='sm_tr_v5_';
const AR=/[\u0600-\u06FF]/;
const SKIP='script,style,noscript,textarea,svg,canvas,video,iframe,audio,[data-notr],.ad,.ads,.banner,.pvid';
const ATTRS=['placeholder','title','aria-label'];

function code(v){ v=String(v||'').toLowerCase().slice(0,2); return LANGS.some(function(l){ return l[0]===v; })?v:'ar'; }
function acctLang(){
  try{
    var s=window.AUTH&&AUTH.sess?AUTH.sess():null;
    var v=s&&s.user&&s.user.user_metadata&&s.user.user_metadata.lang;
    return v?code(v):'';
  }catch(e){ return ''; }
}
function getLang(){
  try{
    var v=localStorage.getItem(SK);
    if(v) return code(v);
    var a=acctLang();
    if(a) return a;
    return 'ar';
  }catch(e){ return 'ar'; }
}
function rememberLang(l){
  try{ localStorage.setItem(SK,code(l)); }catch(e){}
  /* keep the choice on the customer's account too, so another device picks it up */
  try{
    var s=window.AUTH&&AUTH.sess?AUTH.sess():null;
    if(s&&s.access_token){
      fetch(SB_URL+'/auth/v1/user',{method:'PUT',headers:{'apikey':SB_KEY,'Authorization':'Bearer '+s.access_token,'Content-Type':'application/json'},
        body:JSON.stringify({data:{lang:code(l)}})}).catch(function(){});
    }
  }catch(e){}
}
function setLang(l){ rememberLang(l); location.reload(); }
function cacheGet(){ try{ return JSON.parse(localStorage.getItem(CACHE+getLang())||'{}'); }catch(e){ return {}; } }
function cachePut(m){
  try{
    const c=cacheGet(); Object.assign(c,m);
    const k=Object.keys(c); if(k.length>1500){ k.slice(0,300).forEach(function(x){ delete c[x]; }); }
    localStorage.setItem(CACHE+getLang(),JSON.stringify(c));
  }catch(e){}
}
function fnText(){
  try{ return (document.title||'').trim(); }catch(e){ return ''; }
}
async function tr(texts,target){
  const r=await fetch(FN,{method:'POST',headers:{'apikey':SB_KEY,'Authorization':'Bearer '+SB_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({texts:texts,target:target})});
  if(!r.ok) throw new Error('translate HTTP '+r.status);
  const j=await r.json();
  const out={};
  (j.results||[]).forEach(function(x){ if(x&&x.src!=null&&x.text) out[x.src]=x.text; });
  return out;
}
async function detect(text){
  try{
    const r=await fetch(FN,{method:'POST',headers:{'apikey':SB_KEY,'Authorization':'Bearer '+SB_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({op:'detect',text:text})});
    const j=await r.json(); return (j&&j.lang)||'';
  }catch(e){ return ''; }
}
async function trOne(text,target){
  try{ const m=await tr([text],target); return m[text]||text; }catch(e){ return text; }
}

/* ---------- in-place translation of the rendered page ---------- */
const doneNodes=new WeakSet();
function pad(orig,core){
  const lead=(orig.match(/^\s*/)||[''])[0], trail=(orig.match(/\s*$/)||[''])[0];
  return lead+core+trail;
}
function walk(root,out){
  if(!root) return;
  const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){
    if(!n.nodeValue||!AR.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
    const p=n.parentElement; if(!p||p.closest(SKIP)) return NodeFilter.FILTER_REJECT;
    if(doneNodes.has(n)) return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT;
  }});
  let n; while((n=tw.nextNode())){
    const t=n.nodeValue.trim();
    if(t.length<2) continue;
    (out[t]=out[t]||[]).push(n);
  }
  const els=root.querySelectorAll?root.querySelectorAll(ATTRS.map(function(a){ return '['+a+']'; }).join(',')):[];
  for(let i=0;i<els.length;i++){
    const el=els[i];
    if(el.closest(SKIP)) continue;
    for(let j=0;j<ATTRS.length;j++){
      const a=ATTRS[j], v=el.getAttribute(a);
      if(!v||!AR.test(v)||el.dataset['tr'+j]) continue;
      const t=v.trim(); if(t.length<2) continue;
      const key='@'+a+':'+t;
      (out[key]=out[key]||[]).push(el);
    }
  }
}
function applyText(nodes,txt){
  nodes.forEach(function(n){
    if(!n||!n.nodeValue) return;
    if(n.nodeType===3){ if(doneNodes.has(n)) return; n.nodeValue=pad(n.nodeValue,txt); doneNodes.add(n); }
    else {
      for(let j=0;j<ATTRS.length;j++){
        const a=ATTRS[j], v=n.getAttribute&&n.getAttribute(a);
        if(v&&v.trim()===txt){ n.dataset['tr'+j]='1'; }
      }
    }
  });
}
function applyAttr(els,txt){
  els.forEach(function(el){
    for(let j=0;j<ATTRS.length;j++){
      const a=ATTRS[j], v=el.getAttribute&&el.getAttribute(a);
      if(v&&v.trim()&&AR.test(v)){ el.setAttribute(a,txt); el.dataset['tr'+j]='1'; }
    }
  });
}
let busy=false, again=false;
const BRAND_AR=/شو\s*مصر/g;
function brandedSource(src){ return src.replace(BRAND_AR,'ShowMasr'); }
async function pageTr(texts,L){
  const inputs=[...new Set(texts.map(brandedSource).filter(s=>AR.test(s)))];
  const translations=inputs.length?await tr(inputs,L):{};
  const out={};
  texts.forEach(function(src){
    const clean=brandedSource(src);
    let txt=!AR.test(clean)?clean:translations[clean];
    if(clean!==src&&typeof txt==='string'){
      if(!/\bShowMasr\b/i.test(txt)) return;
      txt=txt.replace(/\bShowMasr\b/gi,'ShowMasr');
    }
    if(txt) out[src]=txt;
  });
  return out;
}
function pageTranslation(src, translated){
  if(typeof translated!=='string'||!translated.trim()) return '';
  if(/\b(?:please select two distinct languages|invalid language (?:pair|code)|query length limit|mymemory warning)\b/i.test(translated)) return '';
  // Translated UI text must never change prices, quantities or order codes.
  const numbers=s=>String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٬/g,',').replace(/٫/g,'.').match(/\d+(?:[.,]\d+)*/g)||[];
  const before=numbers(src).sort(), after=numbers(translated).sort();
  return before.join('|')===after.join('|')?translated:'';
}
function currencyLabel(src,L){
  const m=String(src).match(/^([\d,.]+)\s*ج\.م\.?$/);
  if(!m) return '';
  return L==='en'?'EGP '+m[1]:m[1]+' EGP';
}
async function pass(){
  const L=getLang();
  if(L==='ar'){ return; }
  if(busy){ again=true; return; }
  busy=true;
  try{
    for(let round=0; round<4; round++){
      again=false;
      const out={}; walk(document.body,out);
      const keys=Object.keys(out).filter(function(k){ return k.charAt(0)!=='@'; });
      const akeys=Object.keys(out).filter(function(k){ return k.charAt(0)==='@'; });
      const c=cacheGet();
      const need=[];
      keys.forEach(function(k){
        const dict=dictGet(k,L);
        if(dict){ applyText(out[k],dict); return; }
        const local=currencyLabel(k,L), saved=pageTranslation(k,c[k]);
        if(local||saved) applyText(out[k],local||saved); else need.push(k);
      });
      akeys.forEach(function(k){ const t=k.slice(k.indexOf(':')+1), dict=dictGet(t,L), saved=pageTranslation(t,c[t]);
        if(dict) applyAttr(out[k],dict); else if(saved) applyAttr(out[k],saved); else need.push(t); });
      const uniq=need.filter(function(v,i,a){ return a.indexOf(v)===i; });
      for(let i=0;i<uniq.length;i+=80){
        const chunk=uniq.slice(i,i+80);
        let m={};
        try{ m=await pageTr(chunk,L); }catch(e){ m={}; }
        chunk.forEach(function(t){ m[t]=pageTranslation(t,m[t]); if(!m[t]) delete m[t]; });
        cachePut(m);
        chunk.forEach(function(t){
          if(!m[t]) return;
          if(out[t]) applyText(out[t],m[t]);
          const k='@placeholder:'+t;
          if(out[k]) applyAttr(out[k],m[t]);
          ['@title:','@aria-label:'].forEach(function(p){ if(out[p+t]) applyAttr(out[p+t],m[t]); });
        });
      }
      if(!again) break;
    }
    /* page title */
    const tt=fnText();
    if(tt&&AR.test(tt)&&!document.documentElement.dataset.trTitle){
      const m=await pageTr([tt],L).catch(function(){return {};});
      const translated=pageTranslation(tt,m[tt]);
      if(translated){ document.title=translated; document.documentElement.dataset.trTitle='1'; }
    }
  }finally{ busy=false; }
}

function applyDir(){
  const L=getLang();
  const h=document.documentElement;
  h.setAttribute('lang',L);
  h.setAttribute('dir',L==='ar'?'rtl':'ltr');
}

/* ?lang=en in the URL sets the language once, so a link can carry it */
(function initLang(){
  try{
    const q=new URLSearchParams(location.search).get('lang');
    if(q){ const c=code(q); if(c!==getLang()){ localStorage.setItem(SK,c); const u=new URL(location.href); u.searchParams.delete('lang'); history.replaceState(null,'',u.toString()); } }
  }catch(e){}
  applyDir();
})();

let tmr=null;
function kick(){ if(getLang()==='ar') return; clearTimeout(tmr); tmr=setTimeout(pass,320); }
document.addEventListener('DOMContentLoaded',function(){ applyDir(); kick(); });
window.addEventListener('load',kick);
try{
  new MutationObserver(function(muts){
    if(getLang()==='ar') return;
    for(let i=0;i<muts.length;i++){ if(muts[i].addedNodes&&muts[i].addedNodes.length){ kick(); return; } }
  }).observe(document.documentElement,{childList:true,subtree:true});
}catch(e){}

window.SM_I18N={lang:getLang,setLang:setLang,remember:rememberLang,LANGS:LANGS,translate:tr,translateOne:trOne,detect:detect,refresh:kick};
})();
