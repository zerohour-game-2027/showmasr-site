/* Google Analytics 4 — one loader shared by every page on showmasr.com.
   Pages only carry: <script src="/ga.js?v=1" async></script> right after <head>. */
(function () {
  var ID = 'G-P4199GFML9';
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', ID);
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  document.head.appendChild(s);
})();
