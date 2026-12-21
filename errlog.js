/* تسجيل أخطاء العملاء: أي خطأ في الصفحة أو في طلب/دخول/رفع بيتبعت لجدول site_errors */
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
  function send(kind,msg,detail,extra){
    try{
      if(sent>=8) return;
      msg=String(msg==null?'':msg).slice(0,500);
      var k=kind+'|'+msg.slice(0,120);
      if(seen[k]) return;
      seen[k]=1; sent++;
      var body={kind:kind,page:location.pathname,product_id:pid(),message:msg,
        detail:String(detail==null?'':detail).slice(0,2000),user_agent:navigator.userAgent,
        url:location.href,meta:extra||null};
      var r=window.fetch?window.fetch(SB+'/rest/v1/site_errors',{method:'POST',keepalive:true,
        headers:{'apikey':KEY,'Authorization':'Bearer '+KEY,'Content-Type':'application/json','Prefer':'return=minimal'},
        body:JSON.stringify(body)}):null;
      if(r&&r.catch) r.catch(function(){});
    }catch(e){}
  }
  window.SM_ERR=send;
  window.addEventListener('error',function(e){
    try{
      var t=e&&e.target;
      if(t&&t!==window&&t.tagName&&/^(IMG|SCRIPT|LINK|VIDEO|AUDIO|SOURCE)$/.test(t.tagName)){
        send('resource','فشل تحميل '+t.tagName.toLowerCase()+': '+(t.src||t.href||''),null,null); return;
      }
      send('js',(e&&e.message)||'script error',
        (e&&e.error&&e.error.stack)||(e&&e.filename?(e.filename+':'+e.lineno+':'+e.colno):null),null);
    }catch(x){}
  },true);
  window.addEventListener('unhandledrejection',function(e){
    try{ var r=e&&e.reason; send('promise',(r&&(r.message||r))||'unhandled rejection',(r&&r.stack)||null,null); }catch(x){}
  });
  /* أي طلب Supabase بيرجع خطأ بيتسجل تلقائي */
  try{
    var _f=window.fetch;
    if(_f){
      window.fetch=function(input,init){
        var url=String((input&&input.url)||input||'');
        return _f.apply(this,arguments).then(function(res){
          try{ if(!res.ok&&/supabase\.co\/(rest|auth|storage)\/v1\//.test(url)&&res.status>=400){
            send('api','HTTP '+res.status+' — '+url.replace(/^https:\/\/[^\/]+\//,'').slice(0,180),null,{status:res.status});
          } }catch(x){}
          return res;
        },function(err){ try{ send('network','فشل اتصال: '+url.replace(/^https:\/\/[^\/]+\//,'').slice(0,180),(err&&err.message)||null,null); }catch(x){} throw err; });
      };
    }
  }catch(e){}
})();
