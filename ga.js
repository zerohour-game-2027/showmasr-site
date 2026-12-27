/* Google Analytics 4 — one loader shared by every page on showmasr.com.
   ما بيشتغلش قبل موافقة العميل على القياس (consent.js): قبل كده مفيش أي طلب ولا كوكي. */
(function () {
  var ID = 'G-P4199GFML9';
  var loaded = false;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  function load() {
    if (loaded) return;
    loaded = true;
    gtag('js', new Date());
    gtag('config', ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }
  window.SM_GA_LOAD = load;
  if (window.SM_CONSENT_OK && window.SM_CONSENT_OK()) load();
  document.addEventListener('sm-consent-granted', load);
})();
