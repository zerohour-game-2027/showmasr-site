/* ShowMasr — موافقة القياس والإعلانات.
   مفيش أي تتبع (تحليلات الزيارات أو بكسل الإعلانات) بيشتغل قبل ما العميل يوافق.
   الاختيار بيتحفظ على الجهاز، وبيتقدر يتغير من صفحة الخصوصية أو من نفس البانر لما يظهر تاني. */
(function () {
  var KEY = 'sm_consent';        /* granted | denied */
  function get() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  window.SM_CONSENT_OK = function () { return get() === 'granted'; };
  window.SM_CONSENT_STATE = get;

  function grant() {
    set('granted');
    hide();
    try { document.dispatchEvent(new CustomEvent('sm-consent-granted')); } catch (e) {}
  }
  function deny() {
    set('denied');
    hide();
    try { document.dispatchEvent(new CustomEvent('sm-consent-denied')); } catch (e) {}
  }
  window.SM_CONSENT_GRANT = grant;
  window.SM_CONSENT_DENY = deny;
  /* من صفحة الخصوصية: يمسح الاختيار فيرجع البانر يسأل تاني */
  window.SM_CONSENT_RESET = function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    show();
  };

  var el = null;
  function hide() { if (el && el.parentNode) el.parentNode.removeChild(el); el = null; }

  function show() {
    if (el || get()) return;
    el = document.createElement('div');
    el.id = 'smConsent';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'موافقة القياس');
    el.innerHTML =
      '<div class="smc-in">' +
        '<div class="smc-tx">' +
          '<b>نستخدم أدوات قياس الزيارات والإعلانات</b>' +
          '<span>تساعدنا على معرفة الصفحات والمنتجات الأكثر اهتمامًا للعملاء وتحسين الموقع. لا تعمل هذه الأدوات قبل موافقتك، ويمكنك الرفض ومتابعة التصفح بشكل طبيعي.</span>' +
          '<a href="/privacy.html">سياسة الخصوصية</a>' +
        '</div>' +
        '<div class="smc-ac">' +
          '<button type="button" id="smcYes" class="smc-y">أوافق</button>' +
          '<button type="button" id="smcNo" class="smc-n">رفض التتبع</button>' +
        '</div>' +
      '</div>' +
      '<style>' +
      '#smConsent{position:fixed;inset-inline:0;bottom:0;z-index:9999;padding:10px 12px 14px;font-family:inherit;direction:rtl}' +
      '#smConsent .smc-in{max-width:760px;margin:0 auto;background:var(--card,#fff);color:var(--ink,#2b2b2b);border:1.5px solid var(--line,#e7ddd3);border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.14);padding:13px 15px;display:flex;gap:14px;align-items:center;flex-wrap:wrap}' +
      '#smConsent .smc-tx{flex:1 1 320px;min-width:0;font-size:12.5px;line-height:1.85}' +
      '#smConsent .smc-tx b{display:block;font-size:13.5px;margin-bottom:4px}' +
      '#smConsent .smc-tx span{display:block;color:var(--mut,#6b6b6b)}' +
      '#smConsent .smc-tx a{color:var(--ink-or,#BA4E1A);font-weight:800;text-decoration:none;display:inline-block;margin-top:5px;font-size:12px}' +
      '#smConsent .smc-ac{display:flex;gap:8px;flex:0 0 auto;flex-wrap:wrap}' +
      '#smConsent button{font-family:inherit;font-weight:900;font-size:19px;border-radius:12px;padding:10px 16px;cursor:pointer;border:1.5px solid var(--or,#F26522)}' +
      '#smConsent .smc-y{background:var(--or,#F26522);color:#fff}' +
      '#smConsent .smc-n{background:transparent;color:var(--ink,#2b2b2b);border-color:var(--line,#e7ddd3)}' +
      '@media(max-width:520px){#smConsent .smc-ac{width:100%}#smConsent .smc-ac button{flex:1}}' +
      '</style>';
    document.body.appendChild(el);
    document.getElementById('smcYes').onclick = grant;
    document.getElementById('smcNo').onclick = deny;
  }
  window.SM_CONSENT_SHOW = show;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { show(); });
  } else {
    show();
  }
})();
