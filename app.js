const SB_URL='https://lxurfcqzxcszkodlatls.supabase.co';
const SB_KEY='sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
const WA='20127020387';
const CATS=[['تغليف','التغليف'],['طباعة','الطباعة'],['دعاية','الدعاية']];
const COVER_BASE=SB_URL+'/storage/v1/object/public/site/v1/cat/';
const COVERS={'g-box':1,'g-bags':1,'g-couche':1,'g-cards':1,'g-sticker':1,'g-zipper':1,'g-brochure':1};
const ICON='<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z"/><path d="M4 8.5 12 13l8-4.5M12 13v7"/></svg>';
const WAI='<svg class="wa-i" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.02c-.24.68-1.4 1.3-1.93 1.35-.53.06-1.02.24-3.44-.72-2.9-1.14-4.72-4.14-4.86-4.33-.14-.19-1.15-1.53-1.15-2.92 0-1.39.73-2.07 1-2.36.26-.29.57-.36.76-.36l.55.01c.18.01.41-.07.64.49.24.58.81 2 .88 2.14.07.14.12.31.02.5-.09.19-.14.31-.28.48l-.42.49c-.14.14-.29.29-.13.57.16.29.72 1.19 1.55 1.93 1.06.95 1.96 1.24 2.24 1.38.28.14.44.12.6-.07.17-.19.7-.81.88-1.09.19-.28.38-.23.64-.14.26.09 1.65.78 1.93.92.28.14.47.21.54.33.07.11.07.66-.17 1.34z"/></svg>';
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
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function card(p){
  const u=img((p.images||[])[0])||cover(p.group_id);
  return `<a class="p" target="_blank" rel="noopener" href="product.html?p=${encodeURIComponent(p.id)}"><div class="im">${u?`<img src="${u}" alt="" loading="lazy">`:ICON}</div>
   <div class="bd"><div class="nm">${p.name||''}</div>
    <div class="pr"><b>${money(priceOf(p))} ج.م</b><span>/ ${p.qty_unit||'قطعة'}</span></div>
    <div class="mins">ساده من ${money(p.min_qty||1)} ${p.qty_unit||'قطعة'}${p.print_min?' · مطبوع من '+money(p.print_min):''}</div></div></a>`;
}
/* ---- browsing bar under the main header ---- */
function navItems(active){
  const cats=CATS.map(([c,l])=>[l,'groups.html?c='+encodeURIComponent(c),c]);
  const rest=[['تتبع الطلب','track.html'],['الدعم','support.html'],['السلة','cart.html'],['حسابي','account.html'],['التطبيق','app.html']];
  return [['التفاصيل','index.html']].concat(cats,rest)
    .map(([l,h,c])=>`<a href="${h}"${c&&active===c?' class="on"':''}>${l}</a>`).join('');
}
function header(active){
  return `<header class="top"><div class="wrap bar">
   <a class="logo" href="index.html"><span class="mk"><img src="${SB_URL}/storage/v1/object/public/site/v1/logo.png" alt="ShowMasr"></span><span>ShowMasr</span></a>
   <div class="srch" id="smSearch">
    <svg class="srch-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.7-3.7"/></svg>
    <input id="smQ" type="search" placeholder="ابحث عن منتج… علبة، شنطة، كارت" autocomplete="off" enterkeyhint="search" aria-label="ابحث في منتجات شومصر" aria-controls="smRes" aria-expanded="false">
    <button type="button" class="srch-x" id="smQx" aria-label="مسح البحث" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <div class="sres" id="smRes" role="listbox" aria-label="نتايج البحث" hidden></div>
   </div>
   <a class="wa" href="https://wa.me/${WA}" target="_blank" rel="noopener">${WAI}<span>اطلب على واتساب</span></a>
   <div class="acc" id="smAcc">
    <button type="button" class="acc-btn" aria-haspopup="true" aria-expanded="false" aria-controls="smAccMenu"><span>تسجيل الدخول</span><svg class="acc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
    <div class="acc-menu" id="smAccMenu" role="menu"><a role="menuitem" href="gate.html#login">دخول</a><a role="menuitem" href="gate.html#signup">إنشاء حساب</a></div>
   </div></div>
   <nav class="catbar" aria-label="أقسام الموقع"><div class="wrap cati">${navItems(active)}</div></nav></header>`;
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

/* ================= product search (site's own products only) ================= */
function norm(s){
  return String(s==null?'':s).toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
    .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
    .replace(/[^\u0621-\u064A0-9a-z\s]/g,' ')
    .replace(/\s+/g,' ').trim();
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
  'دعايه':['#دعاية'],'اعلان':['#دعاية'],'اعلانات':['#دعاية'],'دعائي':['#دعاية'],'اعلانيه':['#دعاية']
};
let IDX=null;
function loadIndex(){
  if(IDX) return IDX;
  let cached=null;
  try{ cached=JSON.parse(sessionStorage.getItem('smIdx')||'null'); }catch(e){}
  if(cached&&cached.t&&Date.now()-cached.t<300000){ IDX=Promise.resolve(cached.d); return IDX; }
  IDX=Promise.all([
    api('products?select=*,product_materials(name,prices,active)&active=eq.true&order=sort.asc,created_at.desc'),
    api('product_groups?select=*&active=eq.true&order=sort.asc')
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
  const toks=nq.split(' ').filter(Boolean);
  return loadIndex().then(function(d){
    const gById={}; d.groups.forEach(g=>{gById[g.id]=g;});
    const out=[];
    d.products.forEach(function(p){
      const g=gById[p.group_id]||null;
      const hay=norm([p.name,p.qty_unit,g&&g.name,g&&g.cat,p.cat].join(' '));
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
        if(!hit && hay.indexOf(t)>=0){ hit=true; score+=1; }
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
    return '<div class="sres-empty"><b>مفيش منتجات بالكلمة دي</b><span>جرّب: علبة، شنطة، كارت، استيكر، فلاير، رول أب</span></div>';
  }
  const rows=res.items.slice(0,6).map(function(it){
    const u=img((it.p.images||[])[0])||cover(it.p.group_id);
    return `<a class="srow" role="option" target="_blank" rel="noopener" href="product.html?p=${encodeURIComponent(it.p.id)}">
      <span class="sim">${u?`<img src="${u}" alt="" loading="lazy">`:ICON}</span>
      <span class="stx"><b>${esc(it.p.name)}</b><i>${esc((it.g&&it.g.name)||it.p.cat||'')}</i></span>
      <span class="spr">${money(priceOf(it.p))} ج.م</span></a>`;
  }).join('');
  return rows+`<a class="sall" href="search.html?q=${encodeURIComponent(res.q)}">شوف كل النتايج (${res.total})</a>`;
}
window.SM={api,img,cover,money,priceOf,card,header,contact,footer,CATS,WA,ICON,WAI,SB_URL,search,norm,loadIndex,esc};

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
    if(btn){ e.preventDefault(); toggleAcc(btn); return; }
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
      }).catch(function(){ if(document.activeElement===q) show('<div class="sres-empty"><b>مش قادر أحمّل المنتجات دلوقتي</b><span>جرّب تاني بعد لحظة</span></div>'); });
    }
    q.addEventListener('input',function(){ clearTimeout(timer); timer=setTimeout(function(){run();},120); });
    q.addEventListener('focus',function(){ last=''; if(q.value.trim()) run(true); });
    q.addEventListener('keydown',function(e){
      if(e.key==='Enter'){ e.preventDefault();
        var v=q.value.trim(); if(!v) return;
        location.href='search.html?q='+encodeURIComponent(v); }
      else if(e.key==='Escape'){ hide(); q.blur(); }
    });
    if(x) x.addEventListener('click',function(){ q.value=''; last=''; hide(); if(x) x.hidden=true; q.focus(); });
    document.addEventListener('click',function(e){ if(!e.target.closest||!e.target.closest('#smSearch')) hide(); });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',wire); else wire();
  try{ new MutationObserver(wire).observe(document.body,{childList:true,subtree:true}); }catch(e){}
  setTimeout(wire,400);
})();
