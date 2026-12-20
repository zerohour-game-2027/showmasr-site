/* Facebook Pixel — جاهز للتشغيل. حط الـPixel ID في السطر اللي تحت وخلاص.
   سايبه فاضي عن قصد: طول ما هو فاضي مفيش أي كود بيتبعت ولا أي كوكي بيتحط. */
var SM_FB_PIXEL_ID = ''; /* ← مثال: '1234567890123456' */

(function () {
  window.SM_FB = {
    id: SM_FB_PIXEL_ID,
    track: function () {}   /* no-op لحد ما الـID يتحط */
  };
  if (!SM_FB_PIXEL_ID) return;

  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
    n.queue = []; t = b.createElement(e); t.async = !0; t.src = v;
    s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

  fbq('init', SM_FB_PIXEL_ID);
  fbq('track', 'PageView');

  window.SM_FB.track = function (ev, params) {
    try { fbq('track', ev, params || {}); } catch (e) {}
  };
})();
