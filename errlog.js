/* تسجيل أخطاء العملاء — نسخة مُقلَّلة: نوع الحدث + المسار الآمن + الكود/الحالة بس.
   مفيش رسائل أخطاء ولا ستاكات ولا URLs خام (الـquery والـfragment بيتشالوا من أي رابط). */
(function(){
  var SB='https://lxurfcqzxcszkodlatls.supabase.co';
  var KEY='sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
  var sent=0, seen={};
  function pid(){
    try{
      if(window.__PID) return String(window.__PID);
      var q=new URLSearchParams(location.search);
      var p=q.get('p')||q.get('id')||'';
      if(p) return p;
      var m=location.pathname.match(/^\/p\/([^.\/]+)\.html/);
      return m?decodeURIComponent(m[1]):null;
    }catch(e){ return null; }
  }
  /* مسار آمن: الأصل + المسار بس، من غير query ولا fragment ولا بيانات مستخدم */
  function safePath(u){
    try{
      if(!u) return null;
      var x=new URL(String(u),location.href);
      if(x.protocol!=='http:'&&x.protocol!=='https:') return null;
      return (x.origin+x.pathname).slice(0,200);
    }catch(e){ return null; }
  }
  /* احتياط: لو أي نص اتسرّب بالغلط، نشيل الإيميلات والتوكنات */
  function scrub(t){
    var s=String(t==null?'':t);
    s=s.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g,'***@***');
    s=s.replace(/\b[a-f0-9]{24,}\b/gi,'***');
    s=s.replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/g,'***');
    return s.slice(0,120);
  }
  function pathOnly(){
    try{ return location.origin + location.pathname; }catch(e){ return null; }
  }
  function send(kind,code,meta){
    try{
      if(sent>=8) return;
      code=scrub(code).slice(0,40);
      var k=kind+'|'+code;
      if(seen[k]) return;
      seen[k]=1; sent++;
      var m=meta||{};
      var body={kind:kind,page:location.pathname,product_id:pid(),
        message:code||kind,detail:null,user_agent:navigator.userAgent,
        url:pathOnly(),meta:{k:String(m.k||code||'').slice(0,40),status:(m.status==null?null:Number(m.status))}};
      if(m.res) body.meta.res=m.res;              /* مسار المورد الآمن */
      if(m.src) body.meta.src=m.src;              /* مسار السكربت الآمن */
      if(m.line!=null) body.meta.line=Number(m.line)||0;
      if(m.col!=null) body.meta.col=Number(m.col)||0;
      var r=window.fetch?window.fetch(SB+'/rest/v1/site_errors',{method:'POST',keepalive:true,
        headers:{'apikey':KEY,'Authorization':'Bearer '+KEY,'Content-Type':'application/json','Prefer':'return=minimal'},
        body:JSON.stringify(body)}):null;
      if(r&&r.catch) r.catch(function(){});
    }catch(e){}
  }
  window.SM_ERR=function(kind,code,extra){ send(kind,code,extra||{}); };
  window.addEventListener('error',function(e){
    try{
      var t=e&&e.target;
      if(t&&t!==window&&t.tagName&&/^(IMG|SCRIPT|LINK|VIDEO|AUDIO|SOURCE)$/.test(t.tagName)){
        send('resource','فشل تحميل '+t.tagName.toLowerCase(),
          {k:t.tagName.toLowerCase(),res:safePath(t.src||t.href||'')}); return;
      }
      /* نوع الخطأ + مكانه بس: مفيش message ولا stack */
      var nm=(e&&e.error&&e.error.name)||'Error';
      send('js',nm,{k:nm,src:safePath((e&&e.filename)||''),line:(e&&e.lineno)||0,col:(e&&e.colno)||0});
    }catch(x){}
  },true);
  window.addEventListener('unhandledrejection',function(e){
    try{ var r=e&&e.reason; var nm=(r&&r.name)||'Error'; send('promise',nm,{k:nm}); }catch(x){}
  });
  /* أي طلب Supabase بيرجع خطأ: الحالة + المسار بس */
  try{
    var _f=window.fetch;
    if(_f){
      window.fetch=function(input,init){
        var url=String((input&&input.url)||input||'');
        return _f.apply(this,arguments).then(function(res){
          try{ if(!res.ok&&/supabase\.co\/(rest|auth|storage)\/v1\//.test(url)&&res.status>=400){
            /* أخطاء متوقعة مش عيوب: باسورد غلط/توكن قديم (400 على token)، وتذكرة مفتوحة أصلاً (409) */
            var expected=(/\/auth\/v1\/token/.test(url)&&res.status===400)||(/sm_support_open_src/.test(url)&&res.status===409);
            if(!expected) send('api','HTTP '+res.status,{k:'http',status:res.status,res:safePath(url)});
          } }catch(x){}
          return res;
        },function(err){
          try{ send('network','network_error',{k:'network',res:safePath(url)}); }catch(x){}
          throw err;
        });
      };
    }
  }catch(e){}
})();

/* لو ملفات الصفحة الأساسية ماحمّلتش (SM مش موجود) بنحاول نحدّث مرة واحدة لوحدنا،
   ولو لسه مش موجود بنقول للعميل يحدّث بدل ما يشوف صفحة فاضية. */
(function(){
  try{
    var shown=false;
    var retried=(/[?&]r=1(&|$)/.test(location.search)||/[?&]r=1(&|$)/.test(location.hash));
    function guard(){
      if(shown) return;
      if(window.SM&&window.SM.header) return;
      /* الصفحة محتاجة SM؟ بنشوف ده بعد التحميل لأن وسم app.js بيتقرا بعد errlog.js */
      if(!document.querySelector('script[src*="app.js"]')) return;
      shown=true;
      if(!retried){
        retried=true;
        try{
          var u=new URL(location.href);
          if(!u.searchParams.has('r')){ u.searchParams.set('r','1'); location.replace(u.toString()); return; }
        }catch(e){}
      }
      try{
        var d=document.createElement('div');
        d.setAttribute('role','alert');
        d.style.cssText='max-width:560px;margin:22px auto;padding:18px 20px;border:1.5px solid #F26522;border-radius:16px;background:#fff;color:#1a1a1a;font-family:inherit;font-weight:800;font-size:15px;line-height:1.9;text-align:center';
        var t=document.createElement('div'); t.textContent='الصفحة مش حملت كاملة';
        var b=document.createElement('button');
        b.type='button'; b.textContent='حدّث الصفحة';
        b.style.cssText='margin-top:12px;border:0;border-radius:14px;padding:12px 20px;background:#F26522;color:#fff;font-family:inherit;font-weight:900;font-size:14px;cursor:pointer';
        b.onclick=function(){ try{ location.reload(); }catch(e){} };
        d.appendChild(t); d.appendChild(b);
        var host=document.getElementById('ct')||document.getElementById('grid')||document.body;
        if(host) host.insertBefore(d, host.firstChild);
      }catch(e){}
    }
    if(document.readyState==='complete') setTimeout(guard,1200);
    window.addEventListener('load',function(){ setTimeout(guard,1200); });
  }catch(e){}
})();
