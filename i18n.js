/* ShowMasr site translation layer — talks to the shared /functions/v1/translate edge function.
   Source language is Arabic; everything except ads/videos ([data-notr]) is translated in place. */
(function(){
const SB_URL='https://lxurfcqzxcszkodlatls.supabase.co';
const SB_KEY='sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
const FN=SB_URL+'/functions/v1/translate';
const LANGS=[['ar','العربية'],['en','English'],['fr','Français'],['de','Deutsch']];
const SK='sm_lang', CACHE='sm_tr_v5_';
const AR=/[\u0600-\u06FF]/;
const SKIP='script,style,noscript,textarea,select,option,svg,canvas,video,iframe,audio,[data-notr],.ad,.ads,.banner,.pvid';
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
        const local=currencyLabel(k,L), saved=pageTranslation(k,c[k]);
        if(local||saved) applyText(out[k],local||saved); else need.push(k);
      });
      akeys.forEach(function(k){ const t=k.slice(k.indexOf(':')+1), saved=pageTranslation(t,c[t]); if(saved) applyAttr(out[k],saved); else need.push(t); });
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
