/* ShowMasr — منتجات القسم لايف من الداتابيز
   أي منتج جديد أو متعدّل من لوحة الإدارة أو تطبيق الإدارة بيظهر هنا فورًا،
   حتى لو صفحة القسم الستاتيك لسه ما اتبنتش. الصفحات الستاتيك بتفضل زي ما هي للسيو. */
(function () {
  var SB = 'https://lxurfcqzxcszkodlatls.supabase.co';
  var KEY = 'sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
  var m = (location.pathname || '').match(/^\/c\/(.+?)\.html?$/);
  if (!m) return;
  var gid = decodeURIComponent(m[1]);
  function money(n) { return (Number(n) || 0) + ' ج.م'; }
  function card(p) {
    var img = (p.images && p.images[0]) || '';
    var unit = p.qty_unit || p.unit || 'قطعة';
    var per = Number(p.per || 0), base = Number(p.base || 0);
    var priceTxt = per > 0 ? (money(base) + '<span>/ ' + per + ' ' + unit + '</span>') : money(base);
    var min = Number(p.min_qty || 1);
    var a = document.createElement('a');
    a.className = 'p'; a.href = '/p/' + encodeURIComponent(p.id) + '.html';
    a.innerHTML = '<div class="im">' + (img ? '<img src="' + img + '" alt="' + (p.name || '') + '" width="640" height="360" loading="lazy" decoding="async">' : '') + '</div>' +
      '<div class="bd"><div class="nm" data-notr="1">' + (p.name || '') + '</div>' +
      '<div class="pr"><b>' + priceTxt + '</b></div>' +
      '<div class="mins" data-notr="1" data-mn="' + min + '" data-u="' + unit + '">من ' + min + ' ' + unit + '</div></div>';
    return a;
  }
  function run() {
    var grid = document.getElementById('grid');
    if (!grid) return;
    fetch(SB + '/rest/v1/products?select=id,name,images,base,per,qty_unit,unit,min_qty,group_id,active&group_id=eq.' + encodeURIComponent(gid) + '&active=eq.true&order=sort', { headers: { apikey: KEY } })
      .then(function (r) { return r.json(); })
      .then(function (rows) {
        if (!Array.isArray(rows) || !rows.length) return;
        var have = {};
        [].forEach.call(grid.querySelectorAll('a.p'), function (a) {
          var mm = (a.getAttribute('href') || '').match(/\/p\/(.+?)\.html/);
          if (mm) have[decodeURIComponent(mm[1])] = 1;
        });
        var added = 0;
        rows.forEach(function (p) {
          if (have[p.id]) return;
          grid.appendChild(card(p)); added++;
        });
        if (added) {
          var cnt = document.getElementById('cnt');
          if (cnt) {
            var n = grid.querySelectorAll('a.p').length;
            cnt.setAttribute('data-cnt', n);
            cnt.textContent = n + ' منتجات';
          }
        }
      }).catch(function () { });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
