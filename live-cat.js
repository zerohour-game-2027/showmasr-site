/* ShowMasr — منتجات القسم لايف من data/catalog.json (v5)
   - الصفحة بقت بتجي بكروت جاهزة في الـHTML، فمفيش طلب شبكة أول ما تفتح: بنستخدم اللي متـرسم.
   - مفيش تكرار: بنطابق الكروت بالـid اللي في اللينك، وأي نسخة زيادة بتتشال.
   - realtime: channel على products و product_groups → تحديث فوري.
   - poll كل ٦٠ ثانية كشبكة أمان لو الـsocket وقع أو اتحجب. */
(function () {
  var SB = 'https://lxurfcqzxcszkodlatls.supabase.co';
  var KEY = 'sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
  var m = (location.pathname || '').match(/^\/c\/(.+?)\.html?$/);
  if (!m) return;
  var gid = decodeURIComponent(m[1]);
  var live = null, pollTimer = null, running = false;

  var IMGB = 'https://showmasr.com/img/';
  function imgu(v) { v = String(v || ''); if (!v) return ''; return /^https?:/i.test(v) ? v : (IMGB + v.split('/').map(encodeURIComponent).join('/')); }
  function money(n) { return (Number(n) || 0) + ' ج.م'; }
  function card(p, isNew) {
    var img = imgu((p.images || [])[0]);
    var unit = p.qty_unit || p.unit || 'قطعة';
    var per = Number(p.per || 0), base = Number(p.base || 0);
    var priceTxt = per > 0 ? (money(base) + '<span>/ ' + per + ' ' + unit + '</span>') : money(base);
    var min = Number(p.min_qty || 1);
    var a = document.createElement('a');
    a.className = 'p';
    /* ٢٧ ديسمبر: المنتج الجديد اللي لسه صفحته ما اتولدتش بالبناء بيفتح على الصفحة الديناميكية
       بدل رابط /p/ مش موجود — وأول ما البناء يولدها بيبقى الكارت نفسه هو اللي في الصفحة الثابتة */
    a.href = isNew ? ('/product.html?p=' + encodeURIComponent(p.id)) : ('/p/'+encodeURIComponent(p.id));
    a.setAttribute('data-pid', p.id);
    a.innerHTML = '<div class="im">' + (img ? '<img src="' + img + '" alt="' + (p.name || '') + '" width="640" height="360" loading="lazy" decoding="async">' : '') + '</div>' +
      '<div class="bd"><div class="nm" data-notr="1">' + (p.name || '') + '</div>' +
      '<div class="pr"><b>' + priceTxt + '</b></div>' +
      '<div class="mins" data-notr="1" data-mn="' + min + '" data-u="' + unit + '">من ' + min + ' ' + unit + '</div></div>';
    return a;
  }
  function idOf(a) {
    var id = a.getAttribute('data-pid');
    if (id) return id;
    var mm = (a.getAttribute('href') || '').match(/\/p\/(.+?)\.html/);
    return mm ? decodeURIComponent(mm[1]) : '';
  }
  function count(n) {
    var cnt = document.getElementById('cnt');
    if (!cnt) return;
    cnt.setAttribute('data-cnt', n);
    cnt.textContent = n + ' منتجات';
  }
  function apply(rows) {
    var grid = document.getElementById('grid');
    if (!grid || !Array.isArray(rows)) return;
    /* ١) فهرس الكروت اللي على الصفحة بالـid — وأي نسخة مكررة بتتشال من أول لحظة */
    var map = {};
    [].forEach.call(grid.querySelectorAll('a.p'), function (a) {
      var id = idOf(a);
      if (!id) return;
      if (!a.getAttribute('data-pid')) a.setAttribute('data-pid', id);
      if (map[id]) { if (a.parentNode) a.parentNode.removeChild(a); return; }
      map[id] = a;
    });
    /* ٢) احذف اللي اتشال من الداتا */
    var have = {}; rows.forEach(function (p) { have[p.id] = 1; });
    Object.keys(map).forEach(function (id) {
      if (!have[id]) { var el = map[id]; if (el && el.parentNode) el.parentNode.removeChild(el); delete map[id]; }
    });
    /* ٣) حدّث اللي موجود (اسم/سعر) وضيف الجديد — من غير أي تكرار */
    rows.forEach(function (p) {
      var el = map[p.id];
      if (el) {
        var nm = el.querySelector('.nm'), pr = el.querySelector('.pr b');
        if (nm && nm.textContent !== (p.name || '')) nm.textContent = p.name || '';
        var unit = p.qty_unit || p.unit || 'قطعة', per = Number(p.per || 0), base = Number(p.base || 0);
        var want = (per > 0 ? (money(base) + '/ ' + per + ' ' + unit) : money(base));
        if (pr && pr.textContent.replace(/\s+/g, ' ').trim() !== want.replace(/\s+/g, ' ').trim()) pr.innerHTML = per > 0 ? (money(base) + '<span>/ ' + per + ' ' + unit + '</span>') : money(base);
      } else {
        var c = card(p, true); grid.appendChild(c); map[p.id] = c;
      }
    });
    count(grid.querySelectorAll('a.p').length);
  }
  function run() {
    if (running) return; running = true;
    /* 2026-12-30: المنتجات بقت من /data/catalog.json — نفس الملف اللي الموقع والتطبيق بيقراوه،
       فمفيش اختلاف بين الكروت والكتالوج. ولو الملف مش متاح لأي سبب، بنرجع للـREST زي الأول. */
    fetch('/data/catalog.json?v=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) {
        var rows = (d && Array.isArray(d.products)) ? d.products.filter(function (x) {
          return x && x.group_id === gid && x.active !== false && !x.parent_id;
        }) : [];
        if (!rows.length) throw 0;
        apply(rows);
      })
      .catch(function () {
        return fetch(SB + '/rest/v1/products?select=id,name,images,base,per,qty_unit,unit,min_qty,group_id,active&group_id=eq.' + encodeURIComponent(gid) + '&active=eq.true&order=sort',
          { cache: 'no-store', headers: { apikey: KEY } })
          .then(function (r) { return r.json(); })
          .then(function (rows) { if (Array.isArray(rows)) apply(rows); });
      })
      .catch(function () { })
      .then(function () { running = false; });
  }
  /* أول تحميل: لو الصفحة فيها كروت جاهزة (SSR) أو القايمة اتـرسمت خلاص، مبنعملش طلب تاني */
  function boot() {
    var grid = document.getElementById('grid');
    var has = !!(grid && grid.querySelector('a.p'));
    if (window.__catRows && window.__catRows.length) { apply(window.__catRows); return; }
    if (!has) run();
  }
  /* realtime: نحمّل supabase-js بس بعد ما الصفحة تخلص تحميل، عشان مايزاحمش التحميل الأساسي */
  function startLive() {
    function sub() {
      try {
        if (!window.supabase || !window.supabase.createClient) return;
        var c = window.__smLiveClient || (window.__smLiveClient = window.supabase.createClient(SB, KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }));
        if (live) return;
        live = c.channel('sm-livecat-' + gid)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, function () { run(); })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'product_groups' }, function () { run(); })
          .subscribe(function (st) { if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') { live = null; } });
      } catch (e) { live = null; }
    }
    if (window.supabase && window.supabase.createClient) return sub();
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js';
    s.async = true; s.onload = sub; s.onerror = function () { };
    document.head.appendChild(s);
  }
  function idle(fn) {
    if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 2500 });
    else setTimeout(fn, 1500);
  }
  function start() {
    boot();
    if (document.readyState === 'complete') idle(startLive);
    else window.addEventListener('load', function () { idle(startLive); });
    pollTimer = setInterval(function () { if (document.visibilityState !== 'hidden') run(); }, 60000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') run(); });
    document.addEventListener('sm:catalog', function () {
      if (window.__catRows && window.__catRows.length) apply(window.__catRows); else run();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
