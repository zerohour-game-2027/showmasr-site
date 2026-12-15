const SB_URL='https://lxurfcqzxcszkodlatls.supabase.co';
const SB_KEY='sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
const WA='20127020387';
const CATS=[['تغليف','التغليف'],['طباعة','الطباعة'],['دعاية','الدعاية']];
const COVER_BASE=SB_URL+'/storage/v1/object/public/site/v1/cat/';
const COVERS={'g-box':1,'g-bags':1,'g-couche':1,'g-cards':1,'g-sticker':1,'g-zipper':1,'g-brochure':1};
const ICON='<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z"/><path d="M4 8.5 12 13l8-4.5M12 13v7"/></svg>';
async function api(path){
  const r=await fetch(SB_URL+'/rest/v1/'+path,{headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY}});
  if(!r.ok) throw new Error('HTTP '+r.status); return r.json();
}
const img=(p)=>p? SB_URL+'/storage/v1/object/public/product-images/'+p : null;
const cover=(g)=>COVERS[g]? (COVER_BASE+g+'.jpg') : null;
const money=(n)=>(Math.round(Number(n||0)*100)/100).toLocaleString('en-US');
function priceOf(p){
  let v=null;
  (p.product_materials||[]).filter(m=>m.active!==false).forEach(m=>{
    const pr=m.prices||{}; Object.keys(pr).forEach(k=>{const n=Number(pr[k]); if(isFinite(n)&&n>0&&(v===null||n<v)) v=n;});
  });
  if(v===null) v=Number(p.base)||0; return v;
}
function card(p){
  const u=img((p.images||[])[0])||cover(p.group_id);
  return `<a class="p" target="_blank" rel="noopener" href="product.html?p=${encodeURIComponent(p.id)}"><div class="im">${u?`<img src="${u}" alt="" loading="lazy">`:ICON}</div>
   <div class="bd"><div class="nm">${p.name||''}</div>
    <div class="pr"><b>${money(priceOf(p))} ج.م</b><span>/ ${p.qty_unit||'قطعة'}</span></div>
    <div class="mins">ساده من ${money(p.min_qty||1)} ${p.qty_unit||'قطعة'}${p.print_min?' · مطبوع من '+money(p.print_min):''}</div></div></a>`;
}
function topbar(){
  return `<div class="topbar" id="smTopBar">
   <div class="tb-media" id="smAdMedia"></div>
   <div class="tb-ph" id="smAdPh"><b>مساحة إعلان</b><span>ارفع صورة أو فيديو ٣–١٠ ثواني من تطبيق الإدارة › الإعلانات</span></div>
   <div class="wrap tb">
    <div class="tb-acc" id="smAcc">
     <button type="button" class="tb-btn" aria-haspopup="true" aria-expanded="false" aria-controls="smAccMenu"><span>تسجيل الدخول</span><svg class="tb-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
     <div class="tb-menu" id="smAccMenu" role="menu"><a role="menuitem" href="gate.html#login">دخول</a><a role="menuitem" href="gate.html#signup">إنشاء حساب</a></div>
    </div></div></div>`;
}
function header(active){
  return topbar()+`<header class="top"><div class="wrap bar">
   <a class="logo" href="index.html"><span class="mk"><img src="${SB_URL}/storage/v1/object/public/site/v1/logo.png" alt="ShowMasr"></span><span>ShowMasr</span></a>
   <nav class="main">${CATS.map(([c,l])=>`<a class="${active===c?'on':''}" target="_blank" rel="noopener" href="groups.html?c=${encodeURIComponent(c)}">${l}</a>`).join('')}
     <a target="_blank" rel="noopener" href="support.html">الدعم</a><a target="_blank" rel="noopener" href="track.html">تتبع الطلب</a><a target="_blank" rel="noopener" href="cart.html">السلة</a><a target="_blank" rel="noopener" href="account.html">حسابي</a><a target="_blank" rel="noopener" href="app.html">التطبيق</a></nav>
   <a class="wa" href="https://wa.me/${WA}" target="_blank" rel="noopener">اطلب على واتساب</a></div></header>`;
}
function contact(){
  return `<div class="contact" id="contact">
    <div><b>تواصل مع شومصر</b><div class="row">خط ساخن: <a href="tel:01287777379">01287777379</a></div>
      <div class="row">واتساب: <a href="https://wa.me/${WA}" target="_blank" rel="noopener">01270203871</a></div>
      <div class="row">إيميل: <a href="mailto:showmasrofficial@gmail.com">showmasrofficial@gmail.com</a></div></div>
    <div><b>تابعنا</b><div class="row"><a href="https://www.facebook.com/printa.showmasr" target="_blank" rel="noopener">فيسبوك — Printa ShowMasr</a></div>
      <div class="row">إنستجرام ويوتيوب قريباً</div></div></div>`;
}
function footer(){
  return `<footer><div class="wrap fg"><div><b>ShowMasr</b><div style="margin-top:6px">تغليف وطباعة ودعاية — شبرا الخيمة، القليوبية.</div></div>
   <div><b>الأقسام</b><div style="margin-top:6px">${CATS.map(([c,l])=>`<a target="_blank" rel="noopener" href="groups.html?c=${encodeURIComponent(c)}" style="display:block;margin-top:4px">${l}</a>`).join('')}</div></div></div></footer>`;
}
window.SM={api,img,cover,money,priceOf,card,topbar,header,contact,footer,CATS,WA,ICON,SB_URL};
(function(){
  function acc(){ return document.getElementById('smAcc'); }
  function close(){ var d=acc(); if(!d) return; d.classList.remove('open');
    var b=d.querySelector('.tb-btn'); if(b) b.setAttribute('aria-expanded','false'); }
  function toggle(b){ var d=acc(); if(!d) return;
    var on=d.classList.toggle('open'); b.setAttribute('aria-expanded', on?'true':'false'); }
  document.addEventListener('click',function(e){
    var t=e.target; if(!t||!t.closest) return;
    var btn=t.closest('.tb-btn');
    if(btn){ e.preventDefault(); toggle(btn); return; }
    if(!t.closest('#smAcc')) close();
  });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'||e.key==='Esc') close(); });

  /* ad strip: same ads table + bucket the admin app writes.
     The bar is always 76px with the login button in it. Media fades in behind
     it when an ad is live; with nothing live the bar stays empty and says
     nothing. The dashed placeholder is only shown with ?adpreview=1. */
  var BUCKET=SB_URL+'/storage/v1/object/public/ads/';
  var MAX_SEC=10;
  function bar(){ return document.getElementById('smTopBar'); }
  function isPreview(){ return /(^|[?&])adpreview=1(&|$)/.test(location.search); }
  function clear(){ var m=document.getElementById('smAdMedia'); if(m) m.innerHTML=''; }
  function openBar(){ var b=bar(); if(b) b.classList.add('sm-on'); }
  function closeBar(){ var b=bar(); if(b){ b.classList.remove('sm-on'); b.classList.remove('sm-preview'); } }
  function fail(){ closeBar(); setTimeout(clear,320); }
  function previewOn(){ var b=bar(); if(!b) return; b.classList.add('sm-on'); b.classList.add('sm-preview'); }
  function paint(a){
    var m=document.getElementById('smAdMedia'); if(!m) return;
    var url=BUCKET+a.media_path;
    if(a.media_kind==='video'){
      var v=document.createElement('video');
      v.muted=true; v.defaultMuted=true; v.loop=true; v.autoplay=true; v.playsInline=true;
      v.setAttribute('muted',''); v.setAttribute('playsinline',''); v.setAttribute('webkit-playsinline','');
      v.setAttribute('preload','auto'); v.setAttribute('disablepictureinpicture','');
      v.setAttribute('aria-label','إعلان شومصر');
      v.addEventListener('loadedmetadata',function(){
        if(v.duration&&v.duration>MAX_SEC+0.5){ fail(); }
      });
      v.addEventListener('error',fail);
      v.addEventListener('canplay',function(){
        var pr=v.play&&v.play(); if(pr&&pr.catch) pr.catch(function(){});
        openBar();
      });
      m.innerHTML=''; m.appendChild(v); v.src=url;
    }else{
      var im=new Image();
      im.alt='إعلان شومصر'; im.decoding='async';
      im.onload=function(){ m.innerHTML=''; m.appendChild(im); openBar(); };
      im.onerror=fail;
      im.src=url;
    }
  }
  var started=false;
  function init(){
    if(started) return;
    var m=document.getElementById('smAdMedia'); if(!m) return;
    started=true;
    if(isPreview()){ previewOn(); return; }
    var now=Date.now();
    SM.api('ads?select=*&status=eq.live&order=sort.asc').then(function(rows){
      var live=(rows||[]).filter(function(a){
        if(!a||!a.media_path) return false;
        if(a.status&&a.status!=='live') return false;
        if(a.starts_at&&Date.parse(a.starts_at)>now) return false;
        if(a.ends_at&&Date.parse(a.ends_at)<now) return false;
        return true;
      }).sort(function(x,y){ return (x.sort||0)-(y.sort||0); });
      var placed=false; live.forEach(function(a){ if(a.placement) placed=true; });
      var pool=placed ? live.filter(function(a){ return a.placement==='site'; }) : live;
      if(pool.length) paint(pool[0]); else closeBar();
    }).catch(function(){ closeBar(); });
  }
  SM.adStrip={open:openBar,close:closeBar,fail:fail,preview:previewOn};
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
  setTimeout(init,500);
})();
