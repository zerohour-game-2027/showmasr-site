/* ShowMasr — service worker للـWeb Push (أساس فقط: لا يلمس أي UI).
   الإشعار بيوصل من الإيدج فانكشن بالشكل: {title, body, url, icon, image, tag, data:{type,screen,id}} */
const SM_CACHE = 'sm-cache-v1';
self.addEventListener('install', function(e){ self.skipWaiting(); });
self.addEventListener('activate', function(e){
  e.waitUntil((async function(){
    try{
      const keys = await caches.keys();
      await Promise.all(keys.filter(function(k){ return k !== SM_CACHE; }).map(function(k){ return caches.delete(k); }));
    }catch(err){}
    await self.clients.claim();
  })());
});

/* الكاش: الرابط بيفضل ثابت (قرار محمود ٥ ديسمبر للسيو)، والمشكلة بتتحل من ناحية التحقق:
   كل طلب صورة أو صفحة بيروح للشبكة بـno-cache، فلو الصورة اتغيّرت على السيرفر بيرجع الملف الجديد
   على طول (ETag مختلف)، ولو ما اتغيّرتش بيرجع 304 من غير تحميل. لو الشبكة وقعت بنخدم من الكاش. */
self.addEventListener('fetch', function(e){
  const req = e.request;
  if (req.method !== 'GET') return;
  let u;
  try { u = new URL(req.url); } catch(err){ return; }
  if (u.origin !== self.location.origin) return;
  const isImg = u.pathname.indexOf('/img/') === 0;
  const isDoc = req.mode === 'navigate';
  if (!isImg && !isDoc) return;
  e.respondWith((async function(){
    const cache = await caches.open(SM_CACHE);
    try{
      const fresh = await fetch(req, { cache: 'no-cache' });
      if (fresh && fresh.ok) { try { cache.put(req, fresh.clone()); } catch(err){} }
      return fresh;
    }catch(err){
      const hit = await cache.match(req);
      if (hit) return hit;
      throw err;
    }
  })());
});

self.addEventListener('push', function(e){
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch(err){ d = { body: e.data ? e.data.text() : '' }; }
  var title = d.title || 'شومصر';
  var opts = {
    body: d.body || '',
    icon: d.icon || '/icon-192.png',
    badge: d.badge || '/icon-192.png',
    dir: 'rtl', lang: 'ar',
    tag: d.tag || (d.data && d.data.type) || 'showmasr',
    renotify: !!d.tag,
    data: d.data || {},
    vibrate: [80, 40, 80]
  };
  if (d.image) opts.image = d.image;
  e.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', function(e){
  e.notification.close();
  var dd = e.notification.data || {};
  var url = dd.url || '/';
  if (!url && dd.screen) url = '/';
  e.waitUntil(self.clients.matchAll({type:'window', includeUncontrolled:true}).then(function(list){
    for (var i=0;i<list.length;i++){
      var c = list[i];
      if (c.url.indexOf(self.location.origin) === 0) { c.focus(); if (c.navigate) { try { c.navigate(url); } catch(err){} } return; }
    }
    return self.clients.openWindow(url);
  }));
});

/* لو الاشتراك اتجدد من المتصفح، بنبعته للداتا من جديد */
self.addEventListener('pushsubscriptionchange', function(e){
  e.waitUntil((async function(){
    try {
      var sub = e.newSubscription || await self.registration.pushManager.subscribe(e.oldSubscription ? e.oldSubscription.options : undefined);
      var j = sub.toJSON();
      await fetch('/rest/v1/rpc/sm_push_web_register', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({p_sub:{endpoint:j.endpoint, keys:j.keys}, p_ua:navigator.userAgent})
      });
    } catch(err){}
  })());
});
