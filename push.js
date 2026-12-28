/* ShowMasr — تسجيل Web Push (أساس للواجهة اللي وكيل المطابقة هيكتبها).
   الاستخدام: await SM_PUSH.enable() / SM_PUSH.disable() / SM_PUSH.state()
   المفتاح العام VAPID بيتقرأ من settings.push_vapid_pub (مش سر). */
(function(){
  var SB = (window.SM_SB_URL || 'https://lxurfcqzxcszkodlatls.supabase.co');
  var KEY = window.SM_SB_KEY || 'sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
  function b64ToU8(b){ var s=(b+'='.repeat((4-b.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/'); var raw=atob(s), out=new Uint8Array(raw.length); for(var i=0;i<raw.length;i++) out[i]=raw.charCodeAt(i); return out; }
  function tok(){ try { return (window.SB && SB.auth && SB.auth.session && SB.auth.session()) || null; } catch(e){ return null; } }
  async function session(){
    try {
      var r = await fetch(SB+'/auth/v1/user', {headers:{apikey:KEY, Authorization:'Bearer '+(tok()&&tok().access_token||'')}});
      if (!r.ok) return null; return await r.json();
    } catch(e){ return null; }
  }
  async function pubKey(){
    var r = await fetch(SB+'/rest/v1/settings?select=value&key=eq.push_vapid_pub', {headers:{apikey:KEY}});
    var j = await r.json(); return (j && j[0] && j[0].value) || window.SM_VAPID_PUB || '';
  }
  async function state(){
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return 'unsupported';
    var reg = await navigator.serviceWorker.getRegistration('/sw.js');
    var sub = reg && await reg.pushManager.getSubscription();
    if (!sub) return Notification.permission === 'denied' ? 'denied' : 'off';
    return 'on';
  }
  async function enable(){
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('unsupported');
    var perm = await Notification.requestPermission();
    if (perm !== 'granted') return 'denied';
    var reg = await navigator.serviceWorker.register('/sw.js', {scope:'/', updateViaCache:'none'});
    await navigator.serviceWorker.ready;
    var k = await pubKey(); if (!k) throw new Error('no_vapid_pub');
    var sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:b64ToU8(k)});
    var j = sub.toJSON();
    var s = tok();
    var r = await fetch(SB+'/rest/v1/rpc/sm_push_web_register', {method:'POST',
      headers:{apikey:KEY, 'Content-Type':'application/json', Authorization:'Bearer '+(s&&s.access_token||'')},
      body: JSON.stringify({p_sub:{endpoint:j.endpoint, keys:j.keys}, p_ua:navigator.userAgent})});
    if (!r.ok) throw new Error('register_failed '+(await r.text()).slice(0,120));
    return 'on';
  }
  async function disable(){
    var reg = await navigator.serviceWorker.getRegistration('/sw.js');
    var sub = reg && await reg.pushManager.getSubscription();
    if (sub) { try { var s=tok(); await fetch(SB+'/rest/v1/rpc/sm_push_web_unregister',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json',Authorization:'Bearer '+(s&&s.access_token||'')},body:JSON.stringify({p_endpoint:sub.endpoint})}); } catch(e){} await sub.unsubscribe(); }
    return 'off';
  }
  window.SM_PUSH = {enable:enable, disable:disable, state:state};
})();
