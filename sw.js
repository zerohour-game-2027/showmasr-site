/* ShowMasr — service worker للـWeb Push (أساس فقط: لا يلمس أي UI).
   الإشعار بيوصل من الإيدج فانكشن بالشكل: {title, body, url, icon, image, tag, data:{type,screen,id}} */
self.addEventListener('install', function(e){ self.skipWaiting(); });
self.addEventListener('activate', function(e){ e.waitUntil(self.clients.claim()); });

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
