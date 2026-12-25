/* ShowMasr — منتجات القسم لايف من الداتابيز (v2)
   - أول رسم: fetch من products على طول (الصفحة الستاتيك للسيو بس).
   - إعادة رسم كاملة: الاسم/السعر/الحذف بيتحدّثوا، مش بس الإضافة.
   - realtime: channel على products و product_groups → إعادة رسم فورية.
   - poll كل ٦٠ ثانية كشبكة أمان لو الـsocket وقع أو اتحجب. */
(function () {
  var SB = 'https://lxurfcqzxcszkodlatls.supabase.co';
  var KEY = 'sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
  var m = (location.pathname || '').match(/^\/c\/(.+?)\.html?$/);
  if (!m) return;
  var gid = decodeURIComponent(m[1]);
  var live = null, pollTimer = null, running = false;

  var IMGB = 'https://lxurfcqzxcszkodlatls.supabase.co/storage/v1/object/public/product-images/';
  function imgu(v) { v = String(v || ''); if (!v) return ''; return /^https?:/i.test(v) ? v : (IMGB + v.split('/').map(encodeURIComponent).join('/')); }
  function money(n) { return (Number(n) || 0) + ' ج.م'; }
  function card(p) {
    var img = imgu((p.images || [])[0]);
    var unit = p.qty_unit || p.unit || 'قطعة';
    var per = Number(p.per || 0), base = Number(p.base || 0);
    var priceTxt = per > 0 ? (money(base) + '<span>/ ' + per + ' ' + unit + '</span>') : money(base);
    var min = Number(p.min_qty || 1);
    var a = document.createElement('a');
    a.className = 'p'; a.href = '/p/' + encodeURIComponent(p.id) + '.html';
    a.setAttribute('data-pid', p.id);
    a.innerHTML = '<div class="im">' + (img ? '<img src="' + img + '" alt="' + (p.name || '') + '" width="640" height="360" loading="lazy" decoding="async">' : '') + '</div>' +
      '<div class="bd"><div class="nm" data-notr="1">' + (p.name || '') + '</div>' +
      '<div class="pr"><b>' + priceTxt + '</b></div>' +
      '<div class="mins" data-notr="1" data-mn="' + min + '" data-u="' + unit + '">من ' + min + ' ' + unit + '</div></div>';
    return a;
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
    var keep = {};
    [].forEach.call(grid.querySelectorAll('a.p'), function (a) {
      var mm = (a.getAttribute('href') || '').match(/\/p\/(.+?)\.html/);
      if (mm) keep[decodeURIComponent(mm[1])] = 1;
    });
    var have = {}; rows.forEach(function (p) { have[p.id] = 1; });
    /* احذف اللي اتشال من الداتا */
    [].forEach.call(grid.querySelectorAll('a.p'), function (a) {
      var id = a.getAttribute('data-pid') || decodeURIComponent(((a.getAttribute('href') || '').match(/\/p\/(.+?)\.html/) || [])[1] || '');
      if (id && !have[id]) a.parentNode.removeChild(a);
    });
    /* حدّث اللي موجود وغيّر الاسم/السعر، وضيف الجديد */
    rows.forEach(function (p) {
      var el = grid.querySelector('a.p[data-pid="' + p.id + '"]');
      if (el) {
        var nm = el.querySelector('.nm'), pr = el.querySelector('.pr b');
        if (nm && nm.textContent !== (p.name || '')) nm.textContent = p.name || '';
        var unit = p.qty_unit || p.unit || 'قطعة', per = Number(p.per || 0), base = Number(p.base || 0);
        var want = (per > 0 ? (money(base) + '/ ' + per + ' ' + unit) : money(base));
        if (pr && pr.textContent.replace(/\s+/g, ' ').trim() !== want.replace(/\s+/g, ' ').trim()) pr.innerHTML = per > 0 ? (money(base) + '<span>/ ' + per + ' ' + unit + '</span>') : money(base);
      } else {
        grid.appendChild(card(p));
      }
    });
    count(grid.querySelectorAll('a.p').length);
  }
  function run() {
    if (running) return; running = true;
    fetch(SB + '/rest/v1/products?select=id,name,images,base,per,qty_unit,unit,min_qty,group_id,active&group_id=eq.' + encodeURIComponent(gid) + '&active=eq.true&order=sort',
      { cache: 'no-store', headers: { apikey: KEY } })
      .then(function (r) { return r.json(); })
      .then(function (rows) { if (Array.isArray(rows)) apply(rows); })
      .catch(function () { })
      .then(function () { running = false; });
  }
  /* realtime: نحمّل supabase-js لو مش موجود (الصفحات دي مش بتستورده دايمًا) */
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
  function start() {
    run();
    startLive();
    pollTimer = setInterval(function () { if (document.visibilityState !== 'hidden') run(); }, 60000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') run(); });
    document.addEventListener('sm:catalog', run);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
