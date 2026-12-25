/* ShowMasr: tiny Supabase client (auth, REST, RPC, storage). No external libraries. */
var SB=(function(){
  var URL_='https://lxurfcqzxcszkodlatls.supabase.co';
  var KEY='sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
  var SK='sm_sb_session_'+(window.SB_APP||'app');
  var sess=null;
  try{ sess=JSON.parse(localStorage.getItem(SK)); }catch(e){}
  function save(s){ sess=s; if(s) localStorage.setItem(SK,JSON.stringify(s)); else localStorage.removeItem(SK); }
  function setFrom(j){
    if(!j||!j.access_token) return null;
    save({access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Math.floor(Date.now()/1000)+(j.expires_in||3600),user:j.user||(sess&&sess.user)});
    return sess;
  }
  function errMsg(j,st){ return (j&&(j.msg||j.message||j.error_description||j.error))||('HTTP '+st); }
  var OFF_MSG='مفيش اتصال بالإنترنت 😔';
  function offErr(){ var e=new Error(OFF_MSG); e.offline=true; e.status=0; return e; }
  function noNet(){ try{ return (typeof navigator!=='undefined' && navigator.onLine===false); }catch(e){ return false; } }
  function raw(path,opts){
    opts=opts||{};
    /* no connection at all: fail now with one plain sentence instead of waiting for a timeout */
    if(noNet()) return Promise.reject(offErr());
    var h={'apikey':KEY};
    if(!opts.anon && sess && sess.access_token) h['Authorization']='Bearer '+sess.access_token;
    if(opts.json!==undefined){ h['Content-Type']='application/json'; }
    if(opts.headers){ for(var k in opts.headers) h[k]=opts.headers[k]; }
    return fetch(URL_+path,{method:opts.method||'GET',headers:h,body:opts.json!==undefined?JSON.stringify(opts.json):opts.body})
      .catch(function(err){
        /* fetch only rejects when the request never reached a server: DNS, refused, offline */
        var m=(err&&err.message)||'';
        if((err&&err.name==='TypeError')||/failed to fetch|networkerror|network ?error|load failed|err_internet|err_name|err_connection|err_address|timed out/i.test(m)) throw offErr();
        throw err;
      });
  }
  function refresh(){
    if(!sess||!sess.refresh_token) return Promise.resolve(false);
    return raw('/auth/v1/token?grant_type=refresh_token',{method:'POST',anon:true,json:{refresh_token:sess.refresh_token}})
      .then(function(r){ return r.json().then(function(j){ if(r.ok&&setFrom(j)) return true; save(null); return false; }); })
      .catch(function(){ return false; });
  }
  function call(path,opts){
    var go=function(){ return raw(path,opts); };
    var pre=Promise.resolve();
    if(sess && sess.expires_at && sess.expires_at-60<Date.now()/1000) pre=refresh();
    return pre.then(go).then(function(r){
      if(r.status===401 && sess){ return refresh().then(function(ok){ return ok? raw(path,opts): r; }); }
      return r;
    });
  }
  function parse(r){
    return r.text().then(function(t){
      var j=null; try{ j=t?JSON.parse(t):null; }catch(e){ j=null; }
      if(!r.ok){ var e=new Error(errMsg(j,r.status)); e.status=r.status; e.body=j; throw e; }
      return j;
    });
  }
  var api={
    OFFLINE_MSG:'مفيش اتصال بالإنترنت 😔',
    offlineErr:offErr,
    noNet:noNet,
    user:function(){ return sess&&sess.user||null; },
    hasSession:function(){ return !!(sess&&sess.access_token); },
    signUp:function(email,password,meta){
      return raw('/auth/v1/signup',{method:'POST',anon:true,json:{email:email,password:password,data:meta||{}}}).then(parse).then(function(j){
        if(j&&j.access_token){ setFrom(j); return sess; }
        return null;
      });
    },
    signIn:function(email,password){
      return raw('/auth/v1/token?grant_type=password',{method:'POST',anon:true,json:{email:email,password:password}}).then(parse).then(function(j){ return setFrom(j); });
    },
    signOut:function(){
      var p=sess?raw('/auth/v1/logout',{method:'POST'}).catch(function(){}):Promise.resolve();
      save(null); return p;
    },
    /* rest('products?select=*&order=sort') ; opts: {method,json,prefer} */
    rest:function(path,opts){
      opts=opts||{};
      var h={}; if(opts.prefer) h['Prefer']=opts.prefer;
      return call('/rest/v1/'+path,{method:opts.method||'GET',json:opts.json,headers:h,anon:opts.anon}).then(parse);
    },
    rpc:function(fn,args){ return call('/rest/v1/rpc/'+fn,{method:'POST',json:args||{}}).then(parse); },
    fn:function(name,body){ return call('/functions/v1/'+name,{method:'POST',json:body||{}}).then(parse); },
    upload:function(bucket,path,file){
      return call('/storage/v1/object/'+bucket+'/'+path.split('/').map(encodeURIComponent).join('/'),
        {method:'POST',body:file,headers:{'Content-Type':file.type||'application/octet-stream','x-upsert':'false'}}).then(parse);
    },
    signedUrl:function(bucket,path,seconds){
      return call('/storage/v1/object/sign/'+bucket+'/'+path.split('/').map(encodeURIComponent).join('/'),
        {method:'POST',json:{expiresIn:seconds||3600}}).then(parse).then(function(j){
          return j&&j.signedURL? URL_+'/storage/v1'+j.signedURL : null;
        });
    },
    remove:function(bucket,paths){
      return call('/storage/v1/object/'+bucket,{method:'DELETE',json:{prefixes:paths}}).then(parse);
    },
    watch:function(table,filter,onRec){
      var ws=null,ref=0,hb=null,closed=false;
      function tok(){ return (sess&&sess.access_token)||KEY; }
      function connect(){
        if(closed) return;
        try{ ws=new WebSocket(URL_.replace('https://','wss://')+'/realtime/v1/websocket?apikey='+encodeURIComponent(KEY)+'&vsn=1.0.0'); }
        catch(e){ return; }
        ws.onopen=function(){
          try{
            var topic='realtime:public:'+table+(filter?':'+filter:'');
            ws.send(JSON.stringify({topic:topic,event:'phx_join',payload:{config:{postgres_changes:[{event:'INSERT',schema:'public',table:table,filter:filter||undefined}]},access_token:tok()},ref:++ref}));
            hb=setInterval(function(){ try{ ws.send(JSON.stringify({topic:'phoenix',event:'heartbeat',payload:{},ref:++ref})); }catch(e){} },25000);
          }catch(e){}
        };
        ws.onmessage=function(m){
          try{ var j=JSON.parse(m.data);
            if(j&&j.event==='postgres_changes'&&j.payload&&j.payload.data){ onRec(j.payload.data.record||j.payload.data.new||{}); }
          }catch(e){}
        };
        ws.onclose=function(){ try{ if(hb) clearInterval(hb); }catch(e){} if(!closed) setTimeout(connect,5000); };
        ws.onerror=function(){ try{ ws.close(); }catch(e){} };
      }
      connect();
      return {close:function(){ closed=true; try{ if(hb) clearInterval(hb); }catch(e){} try{ ws.close(); }catch(e){} }};
    },
    publicUrl:function(bucket,path){ return URL_+'/storage/v1/object/public/'+bucket+'/'+path; },
    url:URL_
  };
  return api;
})();
