(function(){
const SK='sm_web_sess';
const SB_URL='https://lxurfcqzxcszkodlatls.supabase.co';
const SB_KEY='sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
function sess(){ try{ return JSON.parse(localStorage.getItem(SK)||'null'); }catch(e){ return null; } }
function save(j){ localStorage.setItem(SK, JSON.stringify({access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Math.floor(Date.now()/1000)+(j.expires_in||3600),user:j.user})); }
function clear(){ localStorage.removeItem(SK);
  /* 2026-12-29: الخروج بيمسح السلة المحلية — حساب تاني على نفس الجهاز مايشوفش بنود حد تاني */
  try{ localStorage.removeItem('sm_web_cart'); localStorage.removeItem('sm_web_cart_del'); localStorage.removeItem('sm_cart_owner'); }catch(e){}
  /* 2026-12-29: بعد الخروج، سلة الزائر الجديدة مستقلة لحد أول دخول تاني */
  try{ localStorage.removeItem('sm_cart_imported'); }catch(e){} }
/* 2026-12-31: جلسة ميتة (توكن مش صالح/منتهي) — بنمسح مفتاح الجلسة بس (السلة المحلية بتفضل)
   وبنظهر شريط «سجّل دخول تاني» بدل ما سحب السلة يفشل في صمت. */
function sessionBar(){
  try{
    if(document.getElementById('smSessionBar')) return;
    var d=document.createElement('div'); d.id='smSessionBar';
    d.setAttribute('role','alert');
    d.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:99999;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;padding:12px 16px;background:#1a1a1a;color:#fff;font-family:inherit;font-weight:800;font-size:14px;line-height:1.7;box-shadow:0 -4px 18px rgba(0,0,0,.18)';
    var t=document.createElement('span');
    t.textContent='انتهت جلستك — سجّل دخول تاني عشان سلة حسابك تتزامن وتكمّل طلبك.';
    var b=document.createElement('a'); b.href='/gate.html#login'; b.textContent='تسجيل الدخول';
    b.style.cssText='border:0;border-radius:12px;padding:9px 18px;background:#F26522;color:#1B1714;font-family:inherit;font-weight:900;font-size:14px;text-decoration:none'; /* 2026-12-31 تباين: نص غامق على البرتقالي 4.7:1 بدل أبيض 3.15 */
    d.appendChild(t); d.appendChild(b); (document.body||document.documentElement).appendChild(d);
  }catch(e){}
}
function sessionDead(){
  try{ localStorage.removeItem(SK); }catch(e){}
  try{ sessionBar(); }catch(e){}
}
function uid(){ const s=sess(); return s&&s.user?s.user.id:null; }
function expired(s){ return !s || !s.expires_at || (Number(s.expires_at)*1000 - Date.now() < 60000); }
let _refreshing=null;
async function refresh(){
  const s=sess(); if(!s||!s.refresh_token) return null;
  if(_refreshing) return _refreshing;
  _refreshing=(async function(){
    try{
      const r=await fetch(SB_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',
        headers:{'apikey':SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:s.refresh_token})});
      const j=await r.json().catch(function(){ return null; });
      if(!r.ok||!j||!j.access_token){ clear(); return null; }
      save(j); return sess();
    }catch(e){ return null; }
  })();
  try{ return await _refreshing; } finally { _refreshing=null; }
}
/* keeps the visitor signed in between visits: an expired access token is renewed with the refresh token */
async function ensure(){
  let s=sess(); if(!s) return null;
  if(expired(s)) s=await refresh();
  return s;
}
function email(){ const s=sess(); return s&&s.user?s.user.email:null; }
/* الحساب من السيرفر لو الجلسة محفوظة من غير بيانات المستخدم */
async function me(){
  var s=sess(); if(!s||!s.access_token) return null;
  if(s.user&&s.user.id) return s.user;
  try{
    var r=await fetch(SB_URL+'/auth/v1/user',{headers:{apikey:SB_KEY,Authorization:'Bearer '+s.access_token}});
    if(!r.ok) return null;
    var u=await r.json();
    if(u&&u.id){ s.user=u; localStorage.setItem(SK,JSON.stringify(s)); return u; }
  }catch(e){}
  return null;
}
async function call(path,opts){
  opts=opts||{};
  if(opts.auth!==false){ const cur=sess(); if(cur&&expired(cur)) await refresh(); }
  const s=sess();
  const h={'apikey':SB_KEY,'Content-Type':'application/json'};
  h['Authorization']='Bearer '+((opts.auth!==false&&s&&s.access_token)?s.access_token:SB_KEY);
  let r;
  try{ r=await fetch(SB_URL+path,{method:opts.method||'GET',headers:Object.assign(h,opts.headers||{}),body:opts.body}); }
  catch(e){ throw new Error(window.SM_NET_ERR||'يوجد خطأ في الشبكة 😔 — تحقق من اتصالك بالإنترنت وحاول تاني'); }
  let txt; try{ txt=await r.text(); }catch(e){ throw new Error(window.SM_NET_ERR||'يوجد خطأ في الشبكة 😔'); }
  let j=null; try{ j=txt?JSON.parse(txt):null; }catch(e){ j=txt; }
  if(!r.ok){
    const m=(j&&(j.msg||j.message||j.error_description||j.error))||('HTTP '+r.status);
    try{ if(window.SM_ERR) window.SM_ERR('api', 'HTTP '+r.status+' — '+String(path).slice(0,120)+': '+String(m).slice(0,200), JSON.stringify(j||null).slice(0,800)); }catch(e){}
    const err=new Error(m); try{ err.status=r.status; }catch(_e){}
    throw err;
  }
  return j;
}
function isRealMail(m){
  var v=String(m||'').trim().toLowerCase();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v)) return false;
  return !isSyntheticMail(v);
}
/* المصدر لازم يكون واحد من القيم الستة دي بالعربي بالظبط، وإلا sm_set_source بترفض */
var SRC_OK=['صديق','دعوة','فيسبوك','انستجرام','جوجل','تاني'];
async function setSource(source,code){
  var sv=String(source||'').trim();
  if(SRC_OK.indexOf(sv)<0) sv=code?'دعوة':'تاني';
  var cv=String(code||'').trim().toUpperCase()||null;
  for(var i=0;i<2;i++){
    try{ await rpc('sm_set_source',{p_source:sv,p_code:cv}); return true; }
    catch(e){
      try{ console.warn('set_source',e&&e.message); }catch(_e){}
      try{ if(window.SM_ERR) SM_ERR('set_source','rpc_fail',{}); }catch(_e){}
      await new Promise(function(r){setTimeout(r,1500);});
    }
  }
  return false;
}
/* 2026-12-27: نسخة الشروط والأحكام المعتمدة (تاريخ «آخر تحديث» في terms.html).
   بتتخزّن مع كل تسجيل جديد في user_metadata كإثبات موافقة: terms_version + terms_at + terms_url.
   لو terms.html اتحدّث، غيّر التاريخ هنا — النسخة القديمة بتفضل متسجّلة على الحسابات القديمة. */
const TERMS_VER='2026-12-23', TERMS_URL='https://showmasr.com/terms.html';
async function signUp(mail,pw,name,phone,username,extra){
  if(!isRealMail(mail)) throw new Error('EMAIL_REQUIRED');
  /* username بيتبعت في الميتاداتا وtrigger sm_new_user بيكتبه في sm_profiles — نفس شكل حساب التطبيق */
  const un=String(username||'').trim().toLowerCase();
  const data={name:name,phone:phone};
  /* إثبات الموافقة على الشروط: النسخة + الوقت + اللينك، مع التسجيل نفسه */
  data.terms_version=TERMS_VER; data.terms_at=new Date().toISOString(); data.terms_url=TERMS_URL;
  if(un) data.username=un;
  if(extra&&typeof extra==='object'){ Object.keys(extra).forEach(function(k){ if(extra[k]!=='' && extra[k]!=null) data[k]=extra[k]; }); }
  const j=await call('/auth/v1/signup',{auth:false,method:'POST',body:JSON.stringify({email:mail,password:pw,data:data})});
  if(j&&j.access_token){
    save(j);
    /* 2026-12-27: المصدر وكود الدعوة بيتسجلوا بعد التسجيل على طول — والفشل بيظهر مش بيتبلع */
    try{ await setSource(extra&&extra.source, extra&&extra.invite_code); window.__smSourceSet=1; }catch(e){}
  }
  return j;
}
async function rpc(name,body){
  const s=sess();
  const r=await fetch(SB_URL+'/rest/v1/rpc/'+name,{method:'POST',
    headers:{'apikey':SB_KEY,'Authorization':'Bearer '+(s&&s.access_token||SB_KEY),'Content-Type':'application/json'},
    body:JSON.stringify(body||{})});
  const t=await r.text(); let j=null; try{ j=t?JSON.parse(t):null; }catch(e){ j=t; }
  if(!r.ok){ /* 2026-12-31: الحالة بتتحفظ على الخطأ — المسارات بتحتاج تفرّق 401 (جلسة ميتة) عن أي فشل تاني */
    const err=new Error((j&&(j.message||j.hint||j.error))||('HTTP '+r.status)); try{ err.status=r.status; }catch(_e){}
    throw err; }
  return j;
}
async function signIn(mail,pw){
  let prevUid=null;
  try{ const pv=JSON.parse(localStorage.getItem(SK)||'{}'); prevUid=(pv&&pv.user&&pv.user.id)||null; }catch(e){}
  const j=await call('/auth/v1/token?grant_type=password',{auth:false,method:'POST',body:JSON.stringify({email:mail,password:pw})});
  save(j);
  /* 2026-12-27: سلة الضيف بتفضل زي ما هي لما يدخل أو يخرج ويدخل تاني.
     بنمسحها بس لو كان فيه حساب تاني داخل على نفس المتصفح (عشان ما تتسرّبش سلة حساب لحساب) */
  const nowUid=(j&&j.user&&j.user.id)||null;
  if(prevUid && nowUid && prevUid!==nowUid){ try{ localStorage.removeItem(CART); }catch(e){} }
  try{
    if(/account|orders|track|support|chat/.test(location.pathname)){ location.reload(); return j; }
    if(prevUid && nowUid && prevUid!==nowUid){ location.reload(); }
  }catch(e){}
  return j;
}
async function signOut(){ try{ await call('/auth/v1/logout',{method:'POST'}); }catch(e){} clear(); }
function identClean(x){ return String(x||'').replace(/\s/g,''); }
function authMsg(e){
  var m=String((e&&e.message)||e||'');
  if(/invalid login|invalid credentials|invalid_grant/i.test(m)) return 'الإيميل أو كلمة السر مش متطابقين — جرّب تاني بهدوء';
  if(/email not confirmed/i.test(m)) return 'لازم تأكد الإيميل الأول من الرسالة اللي وصلتك';
  if(/rate limit|too many|over_/i.test(m)) return 'محاولات كتير — استنى دقيقة وجرب تاني';
  return m;
}
async function resolveEmail(ident,pw){
  /* 2026-12-28: resolve_login بقى بيلزم كلمة السر — الإرسال من غيرها كان بيرجّع 404 PGRST202
     وده كان بيكسر الدخول بالموبايل واسم المستخدم لكل العملاء. بنبعت كلمة السر مع الطلب. */
  var r=await call('/rest/v1/rpc/resolve_login',{auth:false,method:'POST',body:JSON.stringify({ident:identClean(ident),pw:(pw==null?'':String(pw))})});
  var m=null;
  if(typeof r==='string'){ try{ m=JSON.parse(r); }catch(e){ m=r; } } else { m=r; }
  if(m && typeof m==='object' && m.email) return m.email;
  if(typeof m==='string' && m.indexOf('@')>0) return m;
  return '';
}
async function signInIdent(ident,pw){
  var mail=identClean(ident);
  if(!mail) throw new Error('اكتب الإيميل أو الموبايل أو اسم المستخدم');
  if(mail.indexOf('@')<0){
    var r='';
    try{ r=await resolveEmail(mail,pw); }
    catch(e){ throw new Error('الإيميل أو كلمة السر مش متطابقين — جرّب تاني بهدوء'); }
    if(!r) throw new Error('الإيميل أو كلمة السر مش متطابقين — جرّب تاني بهدوء');
    mail=r;
  }
  try{ return await signIn(mail,pw); }catch(e){ throw new Error(authMsg(e)); }
}
/* إيميلات شكلية للحسابات المسجلة بالموبايل بس — مفيش بريد حقيقي يتبعت عليه */
function isSyntheticMail(m){ return /@showmasr\.(app|test)$/i.test(String(m||'')); }
/* الاستعادة بالبريد بس: إيميل حقيقي -> كود على البريد. إيميل شكلي (@showmasr.app) -> رسالة الدعم */
async function requestResetEmail(ident){
  var raw=String(ident||'').trim();
  var mail=raw.toLowerCase();
  if(!mail || mail.indexOf('@')<0) throw new Error('EMAIL_REQUIRED');
  if(isSyntheticMail(mail)) throw new Error('NO_EMAIL_ON_ACCOUNT');
  try{
    await call('/auth/v1/recover',{auth:false,method:'POST',body:JSON.stringify({email:mail,redirect_to:'https://showmasr.com'})});
  }catch(e){
    var m=String((e&&e.message)||'');
    var w=m.match(/after (\d+) seconds?/i);
    if(w) throw new Error('RATE_WAIT:'+w[1]);
    if(/rate limit|too many|over_/i.test(m)) throw new Error('RATE_HOUR');
    throw e;
  }
  return {channel:'email'};
}
/* الكود اللي في الإيميل: بنتحقق منه ونعمل جلسة، وبعدها بنحفظ كلمة السر الجديدة */
async function verifyRecoveryCode(mail,code){
  const j=await call('/auth/v1/verify',{auth:false,method:'POST',body:JSON.stringify({type:'recovery',email:String(mail||'').trim().toLowerCase(),token:String(code||'').trim()})});
  if(j&&j.access_token){ save(j); return true; }
  throw new Error('invalid code');
}
async function setPasswordForSession(pw){
  let s=null; try{ s=await ensure(); }catch(e){}
  if(!s||!s.access_token) throw new Error('NO_SESSION');
  const r=await fetch(SB_URL+'/auth/v1/user',{method:'PUT',headers:{'apikey':SB_KEY,'Authorization':'Bearer '+s.access_token,'Content-Type':'application/json'},body:JSON.stringify({password:String(pw||'')})});
  if(!r.ok){ let j=null; try{ j=await r.json(); }catch(e){}
    const code=(j&&(j.error_code||j.code))||''; const m=(j&&(j.msg||j.message||j.error_description))||('HTTP '+r.status);
    try{ if(window.SM_ERR) window.SM_ERR('account','set password from reset: HTTP '+r.status+' '+code+' '+m,null); }catch(e){}
    if(/same_password/i.test(String(code))||/different from the old/i.test(m)) throw new Error('SAME_PASSWORD');
    if(r.status===401||r.status===403||/session|jwt|expired/i.test(m)) throw new Error('NO_SESSION');
    if(/least|short|weak|characters/i.test(m)) throw new Error('WEAK_PASSWORD');
    throw new Error('UNKNOWN:'+m); }
  return true;
}
async function redeemResetCode(ident,code,newPassword){
  return await call('/rest/v1/rpc/redeem_reset_code',{auth:false,method:'POST',body:JSON.stringify({p_ident:String(ident||'').trim(),p_code:String(code||'').trim(),p_new:newPassword})});
}
const CART='sm_web_cart';
/* 2026-12-28: لو السلة المحفوظة باظت (JSON مكسور) العميل كان بيلاقيها فاضية من غير أي تفسير.
   دلوقتي بنمسح المكسور ونقول له بصراحة إن السلة اللي كانت محفوظة ضاعت. */
function cart(){ try{ var raw=localStorage.getItem(CART); if(!raw) return []; var v=JSON.parse(raw); return Array.isArray(v)?v:[]; }
  catch(e){ try{ localStorage.removeItem(CART); }catch(_e){} cartFail('السلة المحفوظة عندك باظت — ضيف المنتجات من جديد.'); return []; } }
/* 2026-12-28: لو المتصفح رافض يخزّن (تصفح خاص / المساحة ممتلئة) العميل كان بيضغط
   «أضف للسلة» وميحصلش أي حاجة وميفهمش ليه — بنطلّع له رسالة واضحة بدل السكوت. */
function cartFail(){
  try{
    var el=document.getElementById('smCartFail');
    if(!el){ el=document.createElement('div'); el.id='smCartFail'; el.setAttribute('role','alert');
      el.style.cssText='position:fixed;inset-inline:0;bottom:0;z-index:9999;background:#C0390F;color:#fff;padding:12px 16px;font:700 13px/1.7 system-ui,sans-serif;text-align:center';
      document.body.appendChild(el); }
    el.textContent=arguments.length&&arguments[0]?arguments[0]:'المتصفح مش مسموح له يحفظ السلة — افتح الموقع في نافذة عادية (مش تصفح خاص)، أو اطلب على واتساب.';
    setTimeout(function(){ try{ if(el.parentNode) el.parentNode.removeChild(el); }catch(e){} }, 12000);
  }catch(e){}
}
function saveCart(c){ try{ localStorage.setItem(CART,JSON.stringify(c)); try{ cartSyncSoon(); }catch(e){} return true; }catch(e){ cartFail(); return false; } }
/* ===== 2026-12-28: السلة على الحساب (sm_carts) =====
   العقد مع التطبيق: sm_carts(user_id, items jsonb[], source, version, updated_at).
   - items مصفوفة مباشرة، وكل بند فيه lid/id/qty/print_on/line_total.
   - أي حقل مش فاهمه بيتحفظ ويرجع زي ما هو (بنمرر البند كما هو).
   - الكتابة read-modify-write: نقرا version الأول، ونكتب بس لو عندنا أحدث. */
const CART_VER='sm_cart_ver';
function cartVer(){ try{ return Number(localStorage.getItem(CART_VER)||0)||0; }catch(e){ return 0; } }
function setCartVer(v){ try{ localStorage.setItem(CART_VER,String(Number(v)||0)); }catch(e){} }
function cartUid(){ const s=sess(); return (s&&s.user&&s.user.id)?s.user.id:null; }
function cartNorm(items){
  return (items||[]).map(function(l){
    var o=Object.assign({},l);
    if(!o.lid) o.lid=String(o.id||'')+'|'+(o.print_on?('p'+(o.print_option_id||'')):'s')+((Number(o.tier_q)>0)?('|t'+Number(o.tier_q)):'');
    if(o.print_on==null) o.print_on=!!o.print_on;
    if(o.line_total==null){ try{ o.line_total=(window.SM&&SM.lineTotalOf)?SM.lineTotalOf(o):null; }catch(e){} }
    return o;
  });
}
function cartMerge(a,b){
  var out=(a||[]).slice(), by={};
  out.forEach(function(l,i){ by[l.lid||l.id]=i; });
  (b||[]).forEach(function(l){
    var k=l.lid||l.id, i=by[k];
    if(i==null){ out.push(l); by[k]=out.length-1; }
    else if(Number(l.qty||0)>Number(out[i].qty||0)) out[i]=Object.assign({},out[i],l);
  });
  return out;
}
/* 2026-12-29: حذف البند من السلة كان بيرجع بعد الـsync — لأن cartMerge بيبدأ ببنود السيرفر
   وبيضيف عليها المحلي، فالبند اللي اتحذف محليًا كان بيتقرأ من السيرفر ويرجع تاني.
   الحل: شواهد حذف بالمفتاح (lid||id) بتتستثنى من أي دمج، وبتتشال لو البند رجع للسلة. */
const CART_DEL='sm_web_cart_del';
function cartDelMap(){ try{ var v=JSON.parse(localStorage.getItem(CART_DEL)||'{}'); return (v&&typeof v==='object'&&!Array.isArray(v))?v:{}; }catch(e){ return {}; } }
function cartDelSave(m){ try{ localStorage.setItem(CART_DEL,JSON.stringify(m||{})); }catch(e){} }
function cartDelMark(k){ k=String(k||''); if(!k) return; var m=cartDelMap(); m[k]=Date.now(); cartDelSave(m); }
function cartDropDeleted(list){
  var m=cartDelMap(), live={}; cart().forEach(function(l){ live[String(l.lid||l.id||'')]=1; });
  var ch=false;
  Object.keys(m).forEach(function(k){ if(live[k]){ delete m[k]; ch=true; } });
  if(ch) cartDelSave(m);
  return (list||[]).filter(function(l){ var k=String((l&&(l.lid||l.id||l.pid))||''); return k && !m[k]; });
}
let _cartSyncT=0, _cartSyncRun=false;
/* 2026-12-29: بوابة السحب — ممنوع نكتب على سلة الحساب قبل ما نقراها بنجاح في الصفحة دي.
   من غير البوابة دي كانت أي سلة محلية قديمة (سحب فشل/توكن منتهي) بتمسح سلة الحساب بالكامل. */
let _cartPulled=false;
/* القراءة والكتابة بمقارنة version (sm_cart_get_v / sm_cart_save_v) */
/* 2026-12-29 (عقد المالك): سلة السيرفر هي المصدر الوحيد. عند فتح الموقع/الدخول بنقرا سلة
   السيرفر ونستبدل بها المحلية — ممنوع أي دمج. أي بند مش موجود على السيرفر يبقى محذوف،
   وممنوع يرجع من التخزين المحلي. */
async function cartPull(opts){
  const readOnly=!!(opts&&opts.readOnly);
  const uid=cartUid(); if(!uid) return null;
  try{
    const r=await rpc('sm_cart_get_v',{});
    const srv=(r&&typeof r==='object')?r:null;
    const arr=(srv&&Array.isArray(srv.items))?srv.items:[];
    setCartVer(Number(srv&&srv.version)||0);
    /* 2026-12-29 (قرار المالك): سلة الزائر بتتضاف للسيرفر مرة واحدة عند أول دخول —
       اتحاد بالمفتاح والكمية الأكبر. بعد كده استبدال صريح، والعلامة بتتمسح عند الخروج. */
    /* 2026-12-29 (قرار المالك): استيراد سلة الزائر كل مرة — مش مرة واحدة في العمر.
       لو فيه بنود محلية: اتحاد بالمفتاح (نفس المنتج = نفس البند) والكمية الأكبر، من غير تكرار.
       شواهد الحذف (sm_web_cart_del) بتتشال الأول فالبند المحذوف مبيرجعش. */
    const srvItems=cartNorm(cartFromApp(arr));
    /* 2026-12-29: السلة المحلية بتتستورد بس لو بتاعة زائر أو نفس الحساب.
       لو كانت متسجلة لحساب تاني على نفس الجهاز بتترمي — سلة الحساب هي المرجع. */
    let owner=''; try{ owner=localStorage.getItem('sm_cart_owner')||''; }catch(e){}
    const foreign=!!(owner && owner!==uid);
    if(foreign){ try{ localStorage.removeItem(CART_DEL); }catch(e){} }
    /* سحب للقراءة بس (رجوع التاب للمقدمة/قبل الطلب): بنستبدل المحلية بالسيرفر من غير أي كتابة */
    if(readOnly){
      saveCartRaw(srvItems); _cartPulled=true;
      try{ localStorage.setItem('sm_cart_owner',uid); }catch(e){}
      return srvItems;
    }
    let local=foreign?[]:cartDropDeleted(cartNorm(cart()));
    if(local.length){
      const merged=cartMerge(srvItems, local);
      if(merged.length!==srvItems.length){
        const payload=cartToApp(merged);
        if(payload.length<=50){
          const w=await rpc('sm_cart_save_v',{p_items:payload,p_version:Number(srv&&srv.version)||0});
          if(w&&w.ok){
            setCartVer(Number(w.version)||0);
            /* نعرض اللي رجع من السيرفر نفسه (بعد تصحيح الكميات) مش اللي بعتناه */
            const fixed=Array.isArray(w.items)?cartNorm(cartFromApp(w.items)):merged;
            saveCartRaw(fixed); _cartPulled=true; try{ localStorage.setItem('sm_cart_owner',uid); }catch(e){}
            try{ localStorage.setItem('sm_cart_imported','1'); }catch(e){}
            return fixed;
          }
        }
      }
      saveCartRaw(merged); _cartPulled=true; try{ localStorage.setItem('sm_cart_owner',uid); }catch(e){}
      try{ localStorage.setItem('sm_cart_imported','1'); }catch(e){}
      return merged;
    }
    saveCartRaw(srvItems);
    _cartPulled=true; try{ localStorage.setItem('sm_cart_owner',uid); }catch(e){}
    try{ localStorage.setItem('sm_cart_imported','1'); }catch(e){}
    return srvItems;
  }catch(e){ try{ if(e&&e.status===401) sessionDead(); }catch(_e){} return null; }
}
function saveCartRaw(c){ try{ localStorage.setItem(CART,JSON.stringify(c)); return true; }catch(e){ return false; } }
async function cartPush(){
  const uid=cartUid(); if(!uid||_cartSyncRun) return null;
  _cartSyncRun=true;
  /* 2026-12-29: لو لسه ما سحبنااش سلة الحساب بنجاح في الصفحة دي، بنحاول نسحب الأول.
     فشل السحب = ممنوع الكتابة (بدل ما نمسح سلة الحساب بسلة محلية قديمة). */
  if(!_cartPulled){
    let pulled=null;
    try{ pulled=await cartPull(); }catch(e){ pulled=null; }
    if(pulled===null){ _cartSyncRun=false; return null; }
  }
  try{
    for(var attempt=0;attempt<2;attempt++){
      const g=await rpc('sm_cart_get_v',{});
      const ver=Number(g&&g.version)||0;
      /* 2026-12-29 (عقد المالك): بنكتب السلة المحلية زي ما هي — مفيش اتحاد مع السيرفر.
         المحلية أصلها آخر سحب من السيرفر + العملية اللي العميل عملها. */
      const payload=cartToApp(cartNorm(cart()));
      if(payload.length>50) throw new Error('TOO_MANY_ITEMS');
      const r=await rpc('sm_cart_save_v',{p_items:payload,p_version:ver});
      if(r&&r.ok){
        setCartVer(Number(r.version)||ver+1);
        /* 2026-12-29: الدالة بترجع البنود بعد تصحيح الكميات (max/min/step) — بنعرض اللي رجع
           مش اللي بعتنا، فالعميل يشوف الكمية الصح على طول. */
        if(Array.isArray(r.items)){
          const fixed=cartFromApp(r.items);
          saveCartRaw(fixed);
          try{ if(window.SM&&SM.updateCartBadge) SM.updateCartBadge(); }catch(e){}
          try{ document.dispatchEvent(new CustomEvent('sm-cart-synced',{detail:{items:fixed}})); }catch(e){}
        }
        return r;
      }
      if(r&&r.conflict){
        /* حد تاني كتب — بناخد نسخته كأساس ونعيد كتابة عمليتنا عليها (من غير اتحاد) */
        setCartVer(Number(r.version)||0);
        continue;
      }
      /* فشل: نقرا من السيرفر ونعرض — من غير ما نرجّع أي بند محلي */
      try{ await cartPull(); }catch(e){}
      try{ if(window.SM&&SM.updateCartBadge) SM.updateCartBadge(); }catch(e){}
      try{ document.dispatchEvent(new CustomEvent('sm-cart-synced',{detail:{items:null}})); }catch(e){}
      return r;
    }
  }catch(e){}
  finally{ _cartSyncRun=false; }
  return null;
}
/* mapping بين بند السلة عند الموقع وبند التطبيق على sm_carts (أسماء التطبيق هي المرجع).
   أي حقل من التطبيق مش فاهمه بيتحفظ زي ما هو في web.__raw ويرجع بالحرف. */
function lineToApp(l){
  const o={};
  o.lid=l.lid||null;
  o.pid=l.id||l.pid||null;
  o.name=l.name||null;
  o.qty_unit=l.unit||l.qty_unit||null;
  o.qty=Number(l.qty)||0;
  o.unit_price=(Number(l.price)>0?Number(l.price):null);
  o.tier_q=(Number(l.tier_q)>0?Number(l.tier_q):null);
  o.offer_t=(Number(l.tier_t)>0?Number(l.tier_t):null);
  o.print_on=!!l.print_on;
  o.print_state=(l.print_on?'on':'none');
  o.print_note=l.print_note||null;
  o.print_option_id=l.print_option_id||null;
  o.print_faces=(l.print_on?(Number(l.print_faces)||1):null);
  o.print_names=(l.print_color_name?[String(l.print_color_name)]:null);
  o.file_mode=l.file_mode||null;
  o.file_name=l.file||null;
  o.file_path=l.file_url||null;
  o.files=(l.file?[{name:l.file,size:null,path:l.file_url||null}]:null);
  o.material_id=l.material_id||null;
  o.material_name=l.material_name||null;
  o.notes=l.notes||null;
  o.size=l.size||null;
  o.custom_size=l.custom_size||null;
  o.custom_specs=l.custom_specs||null;
  o.quote_needed=!!l.quote_needed;
  o.is_design=(l.design_choice||null);
  o.wa_ack=!!l.wa_ack;
  try{ o.line_total=(l.line_total!=null?Number(l.line_total):(window.SM&&SM.lineTotalOf?SM.lineTotalOf(l):null)); }catch(e){ o.line_total=l.line_total||null; }
  o.goods=o.line_total;
  /* اللي مش ليه مقابل عند التطبيق (per/step/min/max_qty) بنحفظه في مفتاح خاص بينا */
  o.web={per:Number(l.per)||1,step:Number(l.step)||1,min:Number(l.min)||1,max_qty:(Number(l.max_qty)>0?Number(l.max_qty):null)};
  return o;
}
function lineFromApp(a){
  const w=(a&&a.web)||{};
  const lt=Number(a&&a.line_total)||0, q=Number(a&&a.qty)||0;
  let pr=(a&&Number(a.unit_price)>0)?Number(a.unit_price):0;
  if(!pr&&q>0&&lt>0) pr=Math.round(lt/q*100)/100;
  return {
    lid:(a&&a.lid)||null,
    id:(a&&(a.pid||a.id))||null,
    name:(a&&a.name)||null,
    unit:(a&&(a.qty_unit||a.unit))||'قطعة',
    per:Number(w.per)||1,
    price:pr,
    qty:q,
    step:Number(w.step)||1,
    min:Number(w.min)||1,
    max_qty:(Number(w.max_qty)>0?Number(w.max_qty):null),
    tier_q:(a&&Number(a.tier_q)>0)?Number(a.tier_q):null,
    tier_t:(a&&Number(a.offer_t)>0)?Number(a.offer_t):null,
    print_on:!!(a&&a.print_on),
    print_mode:(a&&a.print_mode)||null,
    print_note:(a&&a.print_note)||null,
    print_option_id:(a&&a.print_option_id)||null,
    print_faces:(a&&Number(a.print_faces)>0)?Number(a.print_faces):1,
    print_color_name:(a&&Array.isArray(a.print_names)&&a.print_names.length)?a.print_names[0]:null,
    file_mode:(a&&a.file_mode)||null,
    file:(a&&(a.file_name||(Array.isArray(a.files)&&a.files[0]?a.files[0].name:null)))||null,
    file_url:(a&&(a.file_path||(Array.isArray(a.files)&&a.files[0]?a.files[0].path:null)))||null,
    material_id:(a&&a.material_id)||null,
    material_name:(a&&a.material_name)||null,
    notes:(a&&a.notes)||null,
    size:(a&&a.size)||null,
    custom_size:(a&&a.custom_size)||null,
    custom_specs:(a&&a.custom_specs)||null,
    quote_needed:!!(a&&a.quote_needed),
    design_choice:(a&&a.is_design)||null,
    wa_ack:!!(a&&a.wa_ack),
    line_total:lt||null
  };
}
function cartToApp(items){ return (items||[]).map(lineToApp); }
function cartFromApp(items){ return (items||[]).map(lineFromApp); }

/* المفتاح: بيتفتح بعد ما نتأكد إن أول كتابة رجعت ok:true بحساب تجريبي */
const CART_SYNC_ON=true;
function cartSyncSoon(){ if(!CART_SYNC_ON) return; if(!cartUid()) return; clearTimeout(_cartSyncT); _cartSyncT=setTimeout(function(){ cartPush(); },2000); }

function lineKeyOf(p,extra){ return String(p.id)+'|'+String((extra&&extra.material_id)||'')+'|'+(extra&&extra.print_on?('p'+(extra.print_option_id||'')):'s')+((extra&&Number(extra.tier_q)>0)?('|t'+Number(extra.tier_q)):''); }
function addToCart(p,qty,extra){ const c=cart(); const key=lineKeyOf(p,extra);
  /* 2026-12-28: نفس حد التطبيق — البند الـ١١ مرفوض بنفس الرسالة */
  if(c.length>=10 && !c.some(x=>((x.lid||x.id)===key))) throw new Error('MAX_LINES'); const i=c.findIndex(x=>((x.lid||('')+x.id)===key)||((!x.lid)&&x.id===p.id&&(!!x.print_on===(!!(extra&&extra.print_on)))));
  const line={lid:key,id:p.id,name:p.name,unit:p.qty_unit||'قطعة',per:window.SM.perOf(p),price:window.SM.priceOf(p),qty:Number(qty)||Number(p.min_qty)||1,
    step:Number(p.step||1)||1,min:Number(p.min_qty||1)||1,
    print_min:Number(p.print_min||0)||0,
    max_qty:(Number(p.max_qty)>0?Number(p.max_qty):null),
    /* قدرة المنتج نفسه على الطباعة — بتتحكم في سطور الطباعة في رسالة الطلب */
    print_enabled:(p.print_enabled!==false),print_mode:p.print_mode||null,
    tiers:(Array.isArray(p.tiers)&&p.tiers.length)?p.tiers:null};
  if(extra){ line.material_id=extra.material_id||null; line.material_name=extra.material_name||null; line.tier_q=(Number(extra.tier_q)>0?Number(extra.tier_q):null); line.tier_t=(Number(extra.tier_t)>0?Number(extra.tier_t):null); if(Number(extra.step)>0) line.step=Number(extra.step); if(Number(extra.min)>0) line.min=Number(extra.min); line.print_on=!!extra.print_on; line.file=extra.file||null; line.file_url=extra.file_url||null; line.print_price=0; line.file_mode=extra.file_mode||null; line.print_color_name=extra.print_color_name||null; line.print_note=extra.print_note||null; line.print_faces=Number(extra.print_faces||1)||1; line.print_option_id=extra.print_option_id||null; line.print_required=!!extra.print_required; }
  if(i>=0){ c[i].qty=line.qty; c[i].step=line.step; c[i].min=line.min; c[i].per=line.per; c[i].price=line.price; c[i].tiers=line.tiers; if(extra){ c[i].tier_q=line.tier_q; c[i].tier_t=line.tier_t; c[i].max_qty=line.max_qty; c[i].material_id=line.material_id; c[i].material_name=line.material_name; c[i].print_on=line.print_on; c[i].file=line.file; c[i].file_url=line.file_url; c[i].print_price=line.print_price; c[i].file_mode=line.file_mode; c[i].print_color_name=line.print_color_name; c[i].print_note=line.print_note; c[i].print_faces=line.print_faces; c[i].print_option_id=line.print_option_id; c[i].print_required=line.print_required; } } else c.push(line);
  if(!saveCart(c)) throw new Error('CART_STORAGE_BLOCKED'); return c.length; }
function setLineFile(id,name,path){ const c=cart(); const i=c.findIndex(x=>(x.lid||x.id)===id); if(i<0) return; c[i].file=name||null; c[i].file_url=path||null; saveCart(c); }
/* التصميم: العميل لازم يحدد — «معايا التصميم» / «تصميم» / «تصميم لوجو» (زي النسخة القديمة) */
function setLineNotes(id,val){ const c=cart(); const i=c.findIndex(x=>(x.lid||x.id)===id); if(i<0) return; const v=String(val||'').slice(0,300).trim(); if(v) c[i].notes=v; else delete c[i].notes; saveCart(c); }
function setLineDesign(id,val){ const c=cart(); const i=c.findIndex(x=>(x.lid||x.id)===id); if(i<0) return; c[i].design_choice=(val==='ready'||val==='design'||val==='logo')?val:null; saveCart(c); }
/* 2026-12-28: تأكيد إرسال التصميم بقى لكل بند مطبوع لوحده */
function setLineAck(id,on){ const c=cart(); const i=c.findIndex(x=>(x.lid||x.id)===id); if(i<0) return; if(on) c[i].wa_ack=true; else delete c[i].wa_ack; saveCart(c); }
/* upload a print/logo file to the same bucket the app uses, under the signed-in user's folder */
async function uploadOrderFile(f){
  const s=sess(); if(!s||!s.access_token) throw new Error('سجّل دخول الأول');
  const safe=String(f.name||'file').replace(/[^\w.\-]+/g,'_').slice(-80)||'file';
  const path=s.user.id+'/'+Date.now()+'-'+safe;
  const r=await fetch(SB_URL+'/storage/v1/object/order-files/'+path,{method:'POST',
    headers:{apikey:SB_KEY,Authorization:'Bearer '+s.access_token,'x-upsert':'true','Content-Type':f.type||'application/octet-stream'},
    body:f});
  if(!r.ok){ let t=''; try{ t=await r.text(); }catch(e){} throw new Error('HTTP '+r.status+' '+String(t).slice(0,120)); }
  return path;
}
/* الحد الأدنى الفعلي للبند: المطبوع ليه حد الطباعة، والسادة ليه الحد العادي */
function lineFloor(l){
  const mn=Number(l.min||1)||1, pm=Number(l.print_min||0)||0;
  return (l.print_on && pm>0) ? Math.max(mn,pm) : mn;
}
/* البند المطبوع مينفعش ينزل تحت حد الطباعة: بنرفع الكمية للحد بدل ما نحوّله سادة */
function revalidatePrint(){
  const c=cart(); let fixed=[];
  c.forEach(function(l){
    const fl=lineFloor(l);
    if(Number(l.qty||0) < fl){ l.qty=fl; fixed.push(l); }
  });
  if(fixed.length) saveCart(c);
  return fixed;
}
/* 2026-12-30 (قاعدة محمود): الشريحة المناسبة = أكبر شريحة بتقسم الكمية بالظبط */
function tierForQ(q,list){
  var qq=Math.round(Number(q)||0), best=null;
  if(!Array.isArray(list)) return null;
  for(var i=0;i<list.length;i++){ var tq=Number(list[i]&&list[i].q), tt=Number(list[i]&&list[i].t); if(tq>0&&tt>0&&qq>=tq&&qq%tq===0) best={q:tq,t:tt}; }
  return best;
}
function setQty(id,q){ const c=cart(); const i=c.findIndex(x=>(x.lid||x.id)===id); if(i<0) return;
  const st=Number(c[i].step||1)||1, mn=Number(c[i].min||1)||1;
  const floor=lineFloor(c[i]);
  let n=Math.round(Number(q)||floor); if(n<floor) n=floor;
  if(st>1){ const base=mn; n=base+Math.round((n-base)/st)*st; if(n<floor) n=floor; }
  /* 2026-12-28: أقصى حد للطلب من اللوحة — لو متحدد، الكمية ميتعدّاه لا بالكتابة ولا بالزيادة */
  const mx=Number(c[i].max_qty)>0?Number(c[i].max_qty):0;
  if(mx>0&&n>mx){ n=mx; if(st>1){ n=base+Math.floor((mx-base)/st)*st; if(n<floor) n=floor; } if(n>mx) n=mx; }
  /* 2026-12-30: الشريحة بتتحدد من الكمية نفسها، وإلا السلة تفضل بسعر شريحة قديمة */
  try{ var _tf=tierForQ(n,c[i].tiers); if(_tf){ c[i].tier_q=_tf.q; c[i].tier_t=_tf.t; } }catch(e){}
  c[i].qty=n; saveCart(c); }
function bumpQty(id,dir){ const c=cart(); const i=c.findIndex(x=>(x.lid||x.id)===id); if(i<0) return;
  const st=Number(c[i].step||1)||1, mn=Number(c[i].min||1)||1;
  setQty(id, Number(c[i].qty||mn)+dir*st); }
function removeLine(id){ cartDelMark(id); saveCart(cart().filter(x=>(x.lid||x.id)!==id)); }
/* 2026-12-29: تفريغ السلة كلها لازم يسجّل شاهد لكل بند، وإلا الدمج بيرجّعهم من السيرفر.
   أي مكان بيفضّي السلة يستخدم الدالة دي مش saveCart([]) على طول. */
function emptyCart(){
  try{ cart().forEach(function(l){ cartDelMark(l.lid||l.id); }); }catch(e){}
  saveCart([]);
}
function cartTotal(){ return cart().reduce((s,l)=>s+window.SM.lineTotalOf(l),0); }
/* بنود السلة بالشكل اللي الـRPC بيستقبله — الأسعار بتتحسب على السيرفر */
function cartItemsPayload(list){
  const c=(list&&list.length)?list:cart();
  return c.map(l=>({product_id:(l.pid||l.id),product_name:l.name,qty:Number(l.qty)||1,qty_unit:l.unit||null,
    custom_size:l.custom_size||null,custom_specs:l.custom_specs||null,quote_needed:!!l.quote_needed,
    notes:(l.custom?('مقاس مخصوص بكميات فقط — المقاس: '+l.custom_size+' — المواصفات: '+l.custom_specs+' — الكمية المطلوبة: '+l.qty+' — السعر تحدده المبيعات حسب المقاس'):(l.notes?String(l.notes).slice(0,300):null)),
    size:l.size||null,material_id:l.material_id||null,material_name:l.material_name||null,
    print_on:!!l.print_on,print_state:(l.print_on?'on':'none'),file_mode:(l.print_on?(l.file_mode||(l.file?'upload':'whatsapp')):null),file:l.file||null,file_url:l.file_url||null,
    print_variant:(l.print_on?'normal':null),
    print_colors:(l.print_on?(Number(l.print_colors)||1):null),
    print_faces:(l.print_on?(Number(l.print_faces)||1):null),
    print_color_names:(l.print_on&&l.print_color_name?[String(l.print_color_name).trim()]:null),
    print_option_id:(l.print_on?(l.print_option_id||null):null),print_mode:(l.print_mode||null),
    print_note:(l.print_on?(l.print_note||null):null),
    /* نفس عُرف النسخة القديمة: معايا التصميم = null، وغير كده اسم الخدمة */
    /* 2026-12-27: sm_site_order_create بترفض 'ready' («خدمة التصميم غلط») فبتبعتها null زي العُرف القديم.
       لو السيرفر بقى يقبل 'ready' نبعت l.design_choice هنا على طول. */
    design_service:(l.print_on&&(l.design_choice==='design'||l.design_choice==='logo'))?l.design_choice:null}));
}
async function placeOrder(customer, items, logoChanged){
  const s=sess(); if(!s) throw new Error('سجّل دخول الأول');
  const c=(items&&items.length)?items:cart(); if(!c.length) throw new Error('السلة فاضية');
  /* server prices the order from the catalogue: no prices, no customer data in the payload */
  /* بيانات العميل اللي كتبها في الشيك أوت هي اللي تتسجل (مش البروفايل) — لازم تطابق رسالة واتساب */
  const payload={customer_name:(customer&&customer.name)||null,customer_phone:(customer&&customer.phone)||null,
    address:(customer&&customer.address)||null,notes:(customer&&customer.notes)||null,items:cartItemsPayload(c)};
  var _lc=(logoChanged!==undefined&&logoChanged!==null)?logoChanged:((customer&&customer.logo_changed!==undefined)?customer.logo_changed:null);
  const r=await call('/rest/v1/rpc/sm_site_order_create',{method:'POST',body:JSON.stringify(_lc===null?{payload:payload}:{payload:payload,logo_changed:!!_lc})});
  const o=Array.isArray(r)?r[0]:r;
  if(!(items&&items.length)) saveCart([]);
  return o;
}
/* طلب زائر بدون حساب: بيتسجل في نفس جدول الطلبات وبياخد رقم SM- قبل أي تحويل على واتساب */
async function guestOrder(customer, items, logoChanged){
  const c=(items&&items.length)?items:cart(); if(!c.length) throw new Error('السلة فاضية');
  const payload={customer_name:(customer&&customer.name)||null,customer_phone:(customer&&customer.phone)||null,
    address:(customer&&customer.address)||null,notes:(customer&&customer.notes)||null,items:cartItemsPayload(c)};
  const r=await call('/rest/v1/rpc/sm_guest_order_create',{auth:false,method:'POST',body:JSON.stringify({payload:payload})});
  const o=Array.isArray(r)?r[0]:r;
  if(!(items&&items.length)) saveCart([]);
  return o;
}
/* كود الإحالة بتاع العميل — من الدالة sm_my_invite_code بس.
   (sm_profiles.invite_code معناها الكود اللي هو استخدمه، مش كوده، وجدول sm_invite_codes مقفول) */
async function myInviteCode(){
  const s=sess(); if(!s||!s.user) return '';
  try{
    const r=await rpc('sm_my_invite_code',{});
    const v=typeof r==='string'?r:(r&&(r.code||r.invite_code||r.sm_my_invite_code))||'';
    return String(v||'').trim().toUpperCase();
  }catch(e){
    try{ console.warn('invite_code',e&&e.message); }catch(_e){}
    try{ if(window.SM_ERR) SM_ERR('invite_code','rpc_fail',{}); }catch(_e){}
    return '';
  }
}
async function myProfile(){
  const s=sess(); if(!s||!s.user) return null;
  try{
    const r=await call('/rest/v1/sm_profiles?select=name,phone,email,username&user_id=eq.'+s.user.id);
    var _p=(Array.isArray(r)&&r.length)?r[0]:null;
    /* 2026-12-31: الاسم بيتكاش عشان الهيدر يكتبه بدل «حسابي» */
    try{ if(_p&&_p.name) localStorage.setItem('sm_name',String(_p.name).trim()); }catch(e){}
    return _p;
  }catch(e){ return null; }
}
/* 2026-12-31: مصدر العميل (جاي منين) — من حسابه، بيتسجل بـsm_set_source */
async function mySource(){
  const s=sess(); if(!s||!s.user) return null;
  try{
    const r=await call('/rest/v1/sm_profiles?select=source&user_id=eq.'+s.user.id);
    return (Array.isArray(r)&&r.length)?(r[0].source||null):null;
  }catch(e){ return null; }
}
async function myAddress(){
  const s=sess(); if(!s) return null;
  const r=await call('/rest/v1/sm_customer_private?select=*&user_id=eq.'+s.user.id);
  return (Array.isArray(r)&&r.length)?r[0]:null;
}
async function saveAddress(ad){
  const s=sess(); if(!s) throw new Error('سجّل دخول الأول');
  const r=await call('/rest/v1/rpc/sm_save_address',{method:'POST',body:JSON.stringify({
    p_governorate:ad.governorate||null,p_area:ad.area||null,p_street:ad.street||null,
    p_building:ad.building||null,p_floor:ad.floor||null,p_apartment:ad.apartment||null,p_landmark:ad.landmark||null})});
  return r;
}
async function myOrders(){
  const s=sess(); if(!s) return [];
  const rows=await call('/rest/v1/orders?select=*,order_items(*),sm_order_contact(phone,address)&user_id=eq.'+s.user.id+'&order=created_at.desc&limit=50');
  /* قدرة المنتج على الطباعة بتحكم سطور الطباعة في نص الطلب — بنجيبها مرة واحدة لكل المنتجات في الطلبات */
  try{
    const ids=[]; (rows||[]).forEach(o=>(o.order_items||[]).forEach(i=>{ if(i.product_id&&ids.indexOf(i.product_id)<0) ids.push(i.product_id); }));
    if(ids.length){
      const ps=await call('/rest/v1/products?select=id,print_enabled,print_mode&id=in.('+ids.map(encodeURIComponent).join(',')+')');
      const map={}; (ps||[]).forEach(p=>{ map[p.id]=p; });
      (rows||[]).forEach(o=>(o.order_items||[]).forEach(i=>{ const p=map[i.product_id]; if(p){ i.print_enabled=(p.print_enabled!==false); i.print_mode=p.print_mode||null; } }));
    }
  }catch(e){}
  return rows;
}
function require_(){ if(!sess()){ location.replace('gate.html'); return false; } return true; }
/* جلسة محفوظة بس الحساب اتمسح أو التوكن بقى مش صالح: بنتأكد من السيرفر ونمسح الجلسة */
async function verifySession(){
  var s=await ensure(); if(!s||!s.access_token) return null;
  try{
    var r=await fetch(SB_URL+'/auth/v1/user',{headers:{apikey:SB_KEY,Authorization:'Bearer '+s.access_token}});
    if(r.status===401||r.status===403||r.status===404){ clear(); return null; }
    return s;
  }catch(e){ return s; }
}
async function changePassword(pw){
  const s=await ensure(); if(!s||!s.access_token) throw new Error('سجّل دخول الأول');
  const r=await fetch(SB_URL+'/auth/v1/user',{method:'PUT',
    headers:{'apikey':SB_KEY,'Authorization':'Bearer '+s.access_token,'Content-Type':'application/json'},
    body:JSON.stringify({password:String(pw||'')})});
  if(!r.ok){ let j=null; try{ j=await r.json(); }catch(e){}
    const m=(j&&(j.msg||j.message||j.error_description||j.error))||('HTTP '+r.status);
    try{ if(window.SM_ERR) window.SM_ERR('account','change password: '+m,null); }catch(e){}
    if(/least|short|weak/i.test(m)) throw new Error('كلمة السر قصيرة — 6 حروف أو أكتر');
    throw new Error('مش قادر أغيّر كلمة السر دلوقتي — جرّب تاني');
  }
  return true;
}

/* إضافة/تغيير بريد الحساب: PUT /auth/v1/user {email} -> كود على البريد الجديد -> verify type=email_change */
async function requestEmailChange(newMail){
  var mail=String(newMail||'').trim().toLowerCase();
  if(!isRealMail(mail)) throw new Error('EMAIL_REQUIRED');
  var s=await ensure(); if(!s||!s.access_token) throw new Error('سجّل دخول الأول');
  var r=await fetch(SB_URL+'/auth/v1/user',{method:'PUT',headers:{'apikey':SB_KEY,'Authorization':'Bearer '+s.access_token,'Content-Type':'application/json'},body:JSON.stringify({email:mail})});
  var j=null; try{ j=await r.json(); }catch(e){}
  if(!r.ok){ var m=String((j&&(j.msg||j.message||j.error_description||j.error_code))||('HTTP '+r.status));
    try{ if(window.SM_ERR) window.SM_ERR('account','email change request: '+m,null); }catch(e){}
    if(/already|registered|exists/i.test(m)) throw new Error('البريد ده مربوط بحساب تاني — استخدم بريد مختلف أو سجّل دخول بيه.');
    if(/rate|too many|over_/i.test(m)) throw new Error('محاولات كتير — استنى دقيقة وجرّب تاني');
    throw new Error('مش قادر أبعت كود التأكيد دلوقتي — جرّب تاني بعد لحظة'); }
  return j||{};
}
/* 2026-12-30: سوبابيز بيبعت كودين لتغيير البريد (القديم والجديد)، ولازم الاتنين يتحققوا.
   بنتحقق بالأيميل القديم الأول وبعدين الجديد — لو الأول غلط بنوقف ونقول للعميل. */
async function verifyEmailChange(newMail,code,oldCode){
  var newM=String(newMail||'').trim().toLowerCase();
  var u=await refreshUser(); var oldM=String((u&&u.email)||'').trim().toLowerCase();
  if(oldCode){ if(!oldM) throw new Error('مش قادر أقرا بريدك الحالي — حدّث الصفحة وجرّب تاني');
    await call('/auth/v1/verify',{auth:false,method:'POST',body:JSON.stringify({type:'email_change',email:oldM,token:String(oldCode).trim()})}); }
  var j=await call('/auth/v1/verify',{auth:false,method:'POST',body:JSON.stringify({type:'email_change',email:newM,token:String(code||'').trim()})});
  if(j&&j.access_token){ save(j); return true; }
  try{ var s=sess(); if(s&&s.access_token){ var r=await fetch(SB_URL+'/auth/v1/user',{headers:{'apikey':SB_KEY,'Authorization':'Bearer '+s.access_token}}); var u=await r.json(); if(u&&u.id){ s.user=u; localStorage.setItem(SK,JSON.stringify(s)); } } }catch(e){}
  return true;
}


/* يقرأ بيانات المستخدم الحالية من السيرفر ويحدّث الجلسة (بعد تأكيد تغيير البريد من اللينك) */
async function refreshUser(){
  var s=sess(); if(!s||!s.access_token) return null;
  try{ var r=await fetch(SB_URL+'/auth/v1/user',{headers:{'apikey':SB_KEY,'Authorization':'Bearer '+s.access_token}});
       var u=await r.json(); if(u&&u.id){ s.user=u; localStorage.setItem(SK,JSON.stringify(s)); return u; } }catch(e){}
  return null;
}

window.AUTH={rpc,emptyCart,cartRepull,tierForQ,mySource,myInviteCode,setSource,isSyntheticMail,isRealMail,require:require_,sess,ensure,refresh,clear,signUp,signIn,signInIdent,authMsg,resolveEmail,requestResetEmail,verifyRecoveryCode,setPasswordForSession,redeemResetCode,changePassword,verifySession,me,signOut,uid,email,cart,saveCart,addToCart,setQty,bumpQty,revalidatePrint,lineFloor,removeLine,setLineAck,setLineFile,setLineDesign,setLineNotes,uploadOrderFile,cartTotal,placeOrder,guestOrder,myOrders,myProfile,myAddress,saveAddress,requestEmailChange,verifyEmailChange,refreshUser,cartPull,cartPush,cartSyncSoon,cartToApp,cartFromApp,lineToApp,lineFromApp};

/* ---- stay signed in between visits ---- */
(function(){ try{ var s=sess(); if(s&&expired(s)) refresh(); }catch(e){} })();

/* ---- 2026-12-28: سحب سلة الحساب أول ما الصفحة تفتح (لو مسجّل دخول) ---- */
(function(){ try{
  if(!CART_SYNC_ON||!cartUid()) return;
  cartPull().then(function(items){
    /* 2026-12-29: الشارة في الهيدر كانت بتفضل على عدّ السلة المحلي القديم بعد السحب —
       العميل يشوف ١ والموقع عنده ٢. بنحدّث الشارة (والحدث) بعد أي سحب. */
    try{ if(window.SM&&SM.updateCartBadge) SM.updateCartBadge(); }catch(e){}
    try{ document.dispatchEvent(new CustomEvent('sm-cart-synced',{detail:{items:items||null}})); }catch(e){}
  }).catch(function(){});
}catch(e){} })();

/* ---- 2026-12-29: سحب السلة كل ما التاب يرجع للمقدمة (مش عند التحميل بس) ----
   قراءة بس: بنستبدل المحلية بسلة الحساب، ومفيش أي كتابة على السيرفر. */
function cartRepull(){
  try{
    if(!cartUid()) return Promise.resolve(null);
    return cartPull({readOnly:true}).then(function(items){
      try{ if(window.SM&&SM.updateCartBadge) SM.updateCartBadge(); }catch(e){}
      try{ document.dispatchEvent(new CustomEvent('sm-cart-synced',{detail:{items:items||null,repull:true}})); }catch(e){}
      return items;
    }).catch(function(){ return null; });
  }catch(e){ return Promise.resolve(null); }
}
try{
  document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible') cartRepull(); });
  window.addEventListener('focus',function(){ cartRepull(); });
  window.addEventListener('pageshow',function(e){ if(e&&e.persisted) cartRepull(); });
}catch(e){}

/* ---- header account button follows the session ---- */
(function(){
  var LOGGED='<a role="menuitem" href="/account.html">حسابي</a><a role="menuitem" href="/orders.html">طلباتي</a><a role="menuitem" href="#" id="smSignOut">تسجيل الخروج</a>';
  var GUEST='<a role="menuitem" href="/gate.html#login">دخول</a><a role="menuitem" href="/gate.html#signup">إنشاء حساب</a>';
  function paint(){
    var box=document.getElementById('smAcc'); if(!box) return;
    var menu=document.getElementById('smAccMenu');
    var btn=box.querySelector('.acc-btn');
    var s=sess(); var on=!!(s&&(s.user||s.access_token));
    /* 2026-12-28: الهيدر بيتبني قبل ما الجلسة تتقري، فالزائر كان بيشوف زرار «حسابي» بيفتح قائمة فاضية
       (مفيش رابط دخول أصلاً). لو مش مسجّل دخول بنستبدل الزرار نفسه برابط مباشر لصفحة الدخول. */
    if(!on && btn && btn.tagName==='BUTTON'){
      var a=document.createElement('a');
      a.className='acc-btn acc-go'; a.setAttribute('href','/gate.html#login');
      a.style.textDecoration='none'; a.setAttribute('aria-expanded','false');
      a.innerHTML='<span>تسجيل الدخول</span>';
      btn.parentNode.replaceChild(a,btn);
      btn=a;
    }
    var lbl=box.querySelector('.acc-btn span');
    if(lbl) lbl.textContent = on?'حسابي':'تسجيل الدخول';
    if(menu) menu.innerHTML = on?LOGGED:GUEST;
  }
  window.SM_AUTHPAINT=paint;
  function boot(){
    paint();
    /* 2026-12-28: هيدر الموقع بيتبني بعد auth.js في بعض الصفحات، فـpaint() كانت بترجع
       بدري والزائر بيفضل شايف «حسابي» بدل «تسجيل الدخول» ومفيش رابط دخول خالص.
       بنعيد الرسم لحد ما الهيدر يبقى موجود، وكمان بعد load. */
    var _tries=0;
    var _t=setInterval(function(){ try{ paint(); }catch(e){} if(++_tries>25) clearInterval(_t); },120);
    window.addEventListener('load',function(){ try{ paint(); }catch(e){} });
    document.addEventListener('click',function(e){
      var t=e.target; if(!t||!t.closest) return;
      if(t.closest('#smSignOut')){ e.preventDefault(); signOut().then(function(){ location.href='/'; }); }
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();

})();
