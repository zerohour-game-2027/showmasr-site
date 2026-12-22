/* ShowMasr — مصدر الزيارة (first-touch) + سطر المصدر فوق رسائل واتساب.
   الصيغة المعتمدة: المصدر: <الموقع|تطبيق العميل> · <الشاشة/الصفحة> · <المنتج أو القسم> · v<النسخة> · حملة: <اسم الحملة>
   - أول مصدر معروف يتحفظ ويفضل (first-touch)، ومفيش حملة = «مباشر».
   - من غير إيموجي ومن غير أي بيانات شخصية.
   - سطر واحد + سطر فاضي + الرسالة الأصلية بالحرف (ordertext.js ما بيتلمسش). */
(function(){
  var KEY='sm_src';
  var PLATFORM='الموقع';
  function get(){ try{ return JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){ return null; } }
  function save(o){ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} }
  function clean(v){ return String(v==null?'':v).trim(); }
  function capture(){
    var q;
    try{ q=new URLSearchParams(location.search); }catch(e){ return get(); }
    var src=clean(q.get('utm_source')||q.get('src')).toLowerCase();
    var camp=clean(q.get('utm_campaign')||q.get('c'));
    if(!src && !camp) return get();
    var cur=get();
    /* first-touch: أول مصدر معروف يفضل معاه */
    if(cur && cur.source) return cur;
    var o={source:src||'direct',campaign:camp,page:location.pathname,ts:new Date().toISOString()};
    save(o);
    return o;
  }
  function pageLabel(){
    var p=(location.pathname||'/');
    if(p==='/'||p==='/index.html') return 'الرئيسية';
    if(p.indexOf('/p/')===0) return 'صفحة المنتج';
    if(p.indexOf('/c/')===0||p.indexOf('/cat/')===0) return 'قسم';
    if(p.indexOf('cart')>=0) return 'السلة';
    if(p.indexOf('checkout')>=0) return 'إتمام الطلب';
    if(p.indexOf('chat')>=0||p.indexOf('help')>=0||p.indexOf('support')>=0) return 'الدعم';
    if(p.indexOf('contact')>=0) return 'صفحة التواصل';
    if(p.indexOf('track')>=0) return 'تتبع الطلب';
    if(p.indexOf('orders')>=0||p.indexOf('account')>=0) return 'حسابي';
    return 'الموقع';
  }
  function ver(){
    var v=document.documentElement.getAttribute('data-ver');
    if(v) return String(v);
    try{ if(window.SM&&SM.VER) return String(SM.VER); }catch(e){}
    /* نسخة الصفحة: من وسم app.js?v=… (نفس بصمة الكاش) */
    try{
      var ss=document.getElementsByTagName('script');
      for(var i=0;i<ss.length;i++){
        var m=(ss[i].src||'').match(/app\.js\?v=([0-9a-z]+)/i);
        if(m) return m[1];
      }
    }catch(e){}
    return '';
  }
  function line(opts){
    opts=opts||{};
    var s=get()||{};
    var parts=['المصدر: '+(opts.platform||PLATFORM)];
    var pg=clean(opts.page)||pageLabel(); if(pg) parts.push(pg);
    var item=clean(opts.item); if(item) parts.push(item);
    /* الموقع ملهوش رقم نسخة (بيتحدّث لحظيًا) — النسخة تظهر في التطبيق بس لما تتبعت صريحة */
    var v=clean(opts.version); if(v) parts.push('v'+v.replace(/^v/,''));
    parts.push('حملة: '+(clean(opts.campaign)||clean(s.campaign)||'مباشر'));
    return parts.join(' · ');
  }
  function wrap(text,opts){
    var t=String(text==null?'':text);
    if(!t) return t;
    if(t.indexOf('المصدر: ' )===0) return t;
    return line(opts)+'\n\n'+t;
  }
  /* المصدر على الحساب/الطلب: بيتبعت مع أي RPC بياخد payload */
  function payload(){ var s=get()||{}; return {src_line:line({}),src_campaign:(clean(s.campaign)||'مباشر')}; }

  /* تثبيت المصدر على الطلب وعلى الحساب (بيتنده بعد نجاح الطلب / أول زيارة بحملة) */
  var SB_URL='https://lxurfcqzxcszkodlatls.supabase.co';
  var SB_KEY='sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
  function postRpc(fn,body){
    var s=null; try{ s=(window.AUTH&&AUTH.sess)?AUTH.sess():null; }catch(e){}
    var tok=(s&&s.access_token)||SB_KEY;
    return fetch(SB_URL+'/rest/v1/rpc/'+fn,{method:'POST',cache:'no-store',headers:{'apikey':SB_KEY,'Authorization':'Bearer '+tok,'Content-Type':'application/json'},body:JSON.stringify(body)});
  }
  function saveOrder(orderId){
    try{
      if(!orderId) return;
      var s=get()||{}; var ln=line({});
      postRpc('sm_order_src_set',{p_order:String(orderId),p_line:ln,p_campaign:clean(s.campaign)||'مباشر'}).catch(function(){});
    }catch(e){}
  }
  function saveProfile(){
    try{
      var sess=null; try{ sess=(window.AUTH&&AUTH.sess)?AUTH.sess():null; }catch(e){}
      if(!sess) return;
      var k='sm_src_sent'; try{ if(sessionStorage.getItem(k)) return; sessionStorage.setItem(k,'1'); }catch(e){}
      var s=get()||{}; if(!s.source&&!s.campaign) return;
      postRpc('sm_profile_src_set',{p_line:line({}),p_campaign:clean(s.campaign)||'مباشر'}).catch(function(){});
    }catch(e){}
  }
  capture();
  try{ setTimeout(saveProfile,1500); }catch(e){}
  window.SM_SRC={capture:capture,line:line,wrap:wrap,get:get,payload:payload,saveOrder:saveOrder,saveProfile:saveProfile};
})();
