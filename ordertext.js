/* ShowMasr — نص طلب واتساب المعتمد (v1) — مصدر واحد للموقع واللوحة والتطبيقات الويب.
   الاستخدام: SM_ORDER_TEXT({id, name, phone, address, total, items:[...]})
   البند: {name, qty, unit, price, per, print_on, print_note, file, material_name,
          print_enabled, print_mode, design_service, custom, custom_size, custom_specs} */
(function(){
  var money=function(n){ return (Math.round(Number(n||0)*100)/100).toLocaleString('en-US'); };
  var ltrRun=function(v){ return '\u2066'+String(v==null?'':v).trim()+'\u2069'; };
  var sepLine=function(){ return '------------------'; }; /* ١٨ شرطة في سطر لوحدها */
  var lotTotal=function(price,per,qty){ var pt=Number(price)||0, pz=Number(per); if(!isFinite(pz)||pz<=0) pz=1; return pt*(Number(qty)||0)/pz; };
  var sizeSafe=function(name){
    return String(name==null?'':name).replace(/(\d+(?:[.,]\d+)?(?:\s*[×xX*]\s*\d+(?:[.,]\d+)?)+)/g,function(m){
      return ltrRun(m.replace(/\s*[×xX*]\s*/g,'×'));
    });
  };
  var sizeOf=function(l){
    if(l.size) return String(l.size).trim();
    var m=String(l.name||'').match(/(\d+(?:[.,]\d+)?(?:\s*[×xX*]\s*\d+(?:[.,]\d+)?)+)/);
    return m?m[1].replace(/\s*[×xX*]\s*/g,' × '):'';
  };
  /* منتج مالوش طباعة أصلاً (ركن سادة) مايظهرش عليه أي سطر طباعة/تصميم/ملف حتى لو البند اتسجل مطبوع */
  var canPrint=function(l){
    if(!l) return false;
    if(l.print_enabled===false) return false;
    if(String(l.print_mode||'')==='plain_only') return false;
    return !!l.print_on;
  };
  var designShort=function(l){
    var dc=(l&&(l.design_choice||l.design_service||l.design))||'';
    if(dc==='ready') return 'لديّ التصميم';
    if(dc==='logo') return 'تصميم لوجو';
    if(dc==='layout'||dc==='design') return 'تصميم';
    if(dc) return 'تصميم';
    /* طلبات قديمة: «لديّ التصميم» كانت بتتسجل null — لو على البند ملف من العميل يبقى معاه تصميم */
    var f=(l&&(l.file_name||l.file_path||(Array.isArray(l.files)&&l.files[0]&&(l.files[0].name||l.files[0].path))));
    if(f) return 'لديّ التصميم';
    return 'لم يُحدَّد بعد';
  };
  /* الرابط الموقّع: العمود order_items.file_path جوه bucket order-files، والتوقيع وقت بناء الرسالة
     (نفس طريقة التطبيقين: POST /storage/v1/object/sign/order-files/<path> {expiresIn:604800}) */
  var SBURL='https://lxurfcqzxcszkodlatls.supabase.co';
  var SBKEY='sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
  var signedCache={};
  /* 2026-12-27: التوكن لازم ييجي من جلسة الموقع (AUTH.sess) — window.SB مش موجود أصلًا،
     فكان التوقيع بيتم بمفتاح anon ويرجع 400 ورسالة الطلب تطلع من غير لينك الملف. */
  var authTok=function(){
    try{ if(window.AUTH&&window.AUTH.sess){ var a=window.AUTH.sess(); if(a&&a.access_token) return a.access_token; } }catch(e){}
    try{ var s=(window.SB&&window.SB.auth&&window.SB.auth.session&&window.SB.auth.session()); return (s&&s.access_token)||''; }catch(e){ return ''; }
  };
  var signPath=function(path){
    path=String(path||''); if(!path) return Promise.resolve('');
    if(signedCache[path]) return Promise.resolve(signedCache[path]);
    var enc=path.split('/').map(encodeURIComponent).join('/');
    return fetch(SBURL+'/storage/v1/object/sign/order-files/'+enc,{method:'POST',
      headers:{apikey:SBKEY,Authorization:'Bearer '+(authTok()||SBKEY),'Content-Type':'application/json'},
      body:JSON.stringify({expiresIn:604800})})
      .then(function(r){ return r.ok?r.json():null; })
      .then(function(j){ var u=(j&&(j.signedURL||j.signedUrl))||''; if(!u) return '';
        if(u.charAt(0)!=='h') u=SBURL+'/storage/v1'+u; signedCache[path]=u; return u; })
      .catch(function(){ return ''; });
  };
  /* تتنده قبل بناء النص (async): بتملّي file_url من file_path */
  var prepItems=function(items){
    items=items||[];
    var jobs=items.map(function(it){
      if(!it) return Promise.resolve();
      /* setLineFile في auth.js بيحط مسار الرفع في file_url نفسه (مش file_path)،
         فلازم نوقّع أي file_url مش رابط كامل — وإلا سطر الملف يطلع بالاسم بس */
      var cur=String(it.file_url||'').trim();
      if(/^https?:\/\//i.test(cur)) return Promise.resolve();
      var raw=String(it.file_path||cur||'').trim();
      if(!raw) return Promise.resolve();
      return signPath(raw).then(function(u){ if(u){ it.file_url=u; it.file_path=raw; } });
    });
    return Promise.all(jobs).then(function(){ return items; });
  };
  var designLine=function(l){
    /* design_choice = اللي العميل اختاره في السلة (لديّ التصميم / تصميم / تصميم لوجو)
       design_service = اللي متسجل في الطلب — «لديّ التصميم» بيتسجل null زي النسخة القديمة */
    var dc=(l&&l.design_choice)||(l&&l.design_service)||(l&&l.design)||'';
    if(dc==='ready') return 'لديّ التصميم';
    if(dc==='logo') return 'مطلوب تصميم لوجو من شومصر';
    if(dc==='design') return 'مطلوب تصميم من شومصر';
    if(dc) return 'مطلوب تصميم من شومصر';
    /* طلبات قديمة: «لديّ التصميم» كانت بتتسجل null — لو البند عليه ملف من العميل
       يبقى التصميم معاه، بدل ما نكتب «لم يُحدَّد بعد» وهي غلط */
    var hasFile=(l&&(l.file_name||l.file_path||(l.file_url&&!/^https?:\/\//i.test(String(l.file_url)))||(Array.isArray(l.files)&&l.files[0]&&(l.files[0].name||l.files[0].path))));
    if(hasFile) return 'لديّ التصميم';
    /* مفيش اختيار = مفيش ادّعاء: ما نكتبش «لديّ التصميم» من غير ما العميل يقولها */
    return 'لم يُحدَّد بعد';
  };
  /* لغة نص الطلب: بتتبع لغة الواجهة (sm_lang) — العربي هو الأصل وبيفضل زي ما هو بالحرف */
  function curLang(){
    try{
      if(window.SM_ORDER_TEXT_LANG) return String(window.SM_ORDER_TEXT_LANG).slice(0,2);
      var l=(window.SM_I18N&&SM_I18N.lang&&SM_I18N.lang())||localStorage.getItem('sm_lang')||'ar';
      return String(l).slice(0,2);
    }catch(e){ return 'ar'; }
  }
  var TBL={
    'en':{'اللوجو: مع الطلب':'Logo: attached','اللوجو: لم يُرسَل بعد':'Logo: not sent yet','اللوجو: غير مطلوب':'Logo: not required','تكلفة الطباعة والتصميم: تُحدد من فريق المبيعات حسب الشكل المطلوب، وتُضاف على الفاتورة.':'Printing and design cost: set by our sales team according to the required look, and added to the invoice.','أي تكلفة غير مشمولة تُضاف على حدة ويتم الاتفاق عليها على واتساب قبل التنفيذ.':'Any cost not included is added separately and agreed on WhatsApp before production.','يُرسَل ملف التصميم عبر واتساب مع الطلب.':'The design file will be sent on WhatsApp with the order.','العربون: ٥٠٪ من إجمالي الطلب بعد إضافة تكلفة الطباعة، يُدفع لتأكيد التنفيذ.':'Deposit: 50% of the order value — paid to confirm production','الشعار: لم يُرسَل بعد':'Logo: not sent yet','الملف: لم يُرسَل بعد':'File: not sent yet', 'لم يُرسَل بعد':'not sent yet','طلب جديد من شومصر':'New order from ShowMasr','الاسم: ':'Name: ','الموبايل: ':'Phone: ','التوصيل: ':'Delivery: ',
      'عدد البنود: ':'Items: ','اللوجو: ':'Logo: ','غير مطلوب':'not required','مع الطلب':'attached','لم يُرسَل بعد':'not sent yet',
      'مقاس مخصوص: ':'Custom size: ','المواصفات: ':'Specs: ','الكمية: ':'Qty: ','المقاس: ':'Size: ','الطباعة: ':'Print: ',
      'التصميم: ':'Design: ','الملف: ':'File: ','اللوجو: ':'Logo: ','هيتعمل':'made by ShowMasr','يُرسَل عبر واتساب':'sent on WhatsApp','لديّ التصميم':'I have the design','مطلوب تصميم من شومصر':'design by ShowMasr','مطلوب تصميم لوجو من شومصر':'logo design by ShowMasr','لم يُحدَّد بعد':'not set yet',
      'ملاحظات: ':'Notes: ','سعر البند: ':'Line price: ','المنتجات: ':'Products: ','الإجمالي: ':'Total: ',' ج.م':' EGP',
      'سعر البند: يحدّده فريق المبيعات حسب المقاس':'Line price: sales will confirm it for the custom size',
      'سعر البند: غير مسجّل، ويؤكّده فريق المبيعات':'Line price: not recorded on this line, sales will confirm',
      'توجد بنود بمقاس خاص تُسعَّر بعرض سعر.':'Some lines are custom size — priced by quotation.',
      'أي تكلفة غير مشمولة — الطباعة في البنود السادة، أو التصميم، أو الشحن — تُضاف على حدة ويتم الاتفاق عليها على واتساب قبل التنفيذ.':'Any cost not included — printing on plain items, design, or shipping — is added separately and agreed on WhatsApp before production.',
      'السعر المذكور هو سعر البند بالمواصفات المختارة، وتُضاف تكلفة الطباعة على حدة.':'The stated price is the price of the item with the selected specifications, and printing cost is added separately.','في حال تنفيذ التصميم من شومصر، تُحتسب تكلفة التصميم بشكل منفصل. وتُحتسب تكلفة تصميم اللوجو بتكلفة مختلفة. ويحدد فريق المبيعات قيمة كل منهما وفقًا للمطلوب في التصميم أو اللوجو، وتُضاف إلى الفاتورة.':'If ShowMasr does the design, the design cost is charged separately, and logo design at a different cost. Our sales team sets each according to what the design or logo needs, and adds it to the invoice.'},
    'fr':{'اللوجو: مع الطلب':'Logo : joint','اللوجو: لم يُرسَل بعد':'Logo : pas encore envoyé','اللوجو: غير مطلوب':'Logo : non requis','تكلفة الطباعة والتصميم: تُحدد من فريق المبيعات حسب الشكل المطلوب، وتُضاف على الفاتورة.':'Coût d’impression et de design : fixé par notre service commercial selon le rendu demandé, et ajouté à la facture.','أي تكلفة غير مشمولة تُضاف على حدة ويتم الاتفاق عليها على واتساب قبل التنفيذ.':'Tout coût non compris est ajouté séparément et convenu sur WhatsApp avant la production.','يُرسَل ملف التصميم عبر واتساب مع الطلب.':'Le fichier de design sera envoyé sur WhatsApp avec la commande.','العربون: ٥٠٪ من إجمالي الطلب بعد إضافة تكلفة الطباعة، يُدفع لتأكيد التنفيذ.':'Acompte : 50 % de la valeur de la commande — versé pour confirmer la production','الشعار: لم يُرسَل بعد':'Logo : pas encore envoyé','الملف: لم يُرسَل بعد':'Fichier : pas encore envoyé', 'لم يُرسَل بعد':'pas encore envoyé','طلب جديد من شومصر':'Nouvelle commande ShowMasr','الاسم: ':'Nom : ','الموبايل: ':'Téléphone : ','التوصيل: ':'Livraison : ',
      'عدد البنود: ':'Articles : ','اللوجو: ':'Logo : ','غير مطلوب':'non requis','مع الطلب':'joint','لم يُرسَل بعد':'pas encore envoyé',
      'مقاس مخصوص: ':'Taille sur mesure : ','المواصفات: ':'Spécifications : ','الكمية: ':'Quantité : ','المقاس: ':'Taille : ','الطباعة: ':'Impression : ',
      'التصميم: ':'Design : ','الملف: ':'Fichier : ','اللوجو: ':'Logo : ','هيتعمل':'réalisé par ShowMasr','يُرسَل عبر واتساب':'envoyé sur WhatsApp','لديّ التصميم':'j’ai le design','مطلوب تصميم من شومصر':'design par ShowMasr','مطلوب تصميم لوجو من شومصر':'design du logo par ShowMasr','لم يُحدَّد بعد':'pas encore défini',
      'ملاحظات: ':'Remarques : ','سعر البند: ':'Prix de la ligne : ','المنتجات: ':'Produits : ','الإجمالي: ':'Total : ',' ج.م':' EGP',
      'سعر البند: يحدّده فريق المبيعات حسب المقاس':'Prix de la ligne : le service commercial le confirmera pour la taille sur mesure',
      'سعر البند: غير مسجّل، ويؤكّده فريق المبيعات':'Prix de la ligne : non enregistré, le service commercial le confirmera',
      'توجد بنود بمقاس خاص تُسعَّر بعرض سعر.':'Certaines lignes sont sur mesure — prix sur devis.',
      'أي تكلفة غير مشمولة — الطباعة في البنود السادة، أو التصميم، أو الشحن — تُضاف على حدة ويتم الاتفاق عليها على واتساب قبل التنفيذ.':"Tout coût non compris — impression sur les articles unis, design ou livraison — est ajouté séparément et convenu sur WhatsApp avant la production.",
      'السعر المذكور هو سعر البند بالمواصفات المختارة، وتُضاف تكلفة الطباعة والتصميم على حدة.':"Le prix indiqué est celui de l'article avec les spécifications choisies ; les frais d'impression et de design sont ajoutés séparément."},
    'de':{'اللوجو: مع الطلب':'Logo: beigefügt','اللوجو: لم يُرسَل بعد':'Logo: noch nicht gesendet','اللوجو: غير مطلوب':'Logo: nicht erforderlich','تكلفة الطباعة والتصميم: تُحدد من فريق المبيعات حسب الشكل المطلوب، وتُضاف على الفاتورة.':'Druck- und Designkosten: werden vom Vertrieb je nach gewünschter Ausführung festgelegt und der Rechnung hinzugefügt.','أي تكلفة غير مشمولة تُضاف على حدة ويتم الاتفاق عليها على واتساب قبل التنفيذ.':'Jede nicht enthaltene Kostenposition kommt separat hinzu und wird vor Produktionsbeginn über WhatsApp vereinbart.','يُرسَل ملف التصميم عبر واتساب مع الطلب.':'Die Designdatei wird per WhatsApp mit der Bestellung gesendet.','العربون: ٥٠٪ من إجمالي الطلب بعد إضافة تكلفة الطباعة، يُدفع لتأكيد التنفيذ.':'Anzahlung: 50 % des Bestellwerts — zahlbar zur Bestätigung der Produktion','الشعار: لم يُرسَل بعد':'Logo: noch nicht gesendet','الملف: لم يُرسَل بعد':'Datei: noch nicht gesendet', 'لم يُرسَل بعد':'noch nicht gesendet','طلب جديد من شومصر':'Neue Bestellung von ShowMasr','الاسم: ':'Name: ','الموبايل: ':'Telefon: ','التوصيل: ':'Lieferung: ',
      'عدد البنود: ':'Positionen: ','اللوجو: ':'Logo: ','غير مطلوب':'nicht erforderlich','مع الطلب':'beigefügt','لم يُرسَل بعد':'noch nicht gesendet',
      'مقاس مخصوص: ':'Sondermaß: ','المواصفات: ':'Spezifikationen: ','الكمية: ':'Menge: ','المقاس: ':'Maß: ','الطباعة: ':'Druck: ',
      'التصميم: ':'Design: ','الملف: ':'Datei: ','اللوجو: ':'Logo: ','هيتعمل':'von ShowMasr erstellt','يُرسَل عبر واتساب':'per WhatsApp gesendet','لديّ التصميم':'Design liegt vor','مطلوب تصميم من شومصر':'Design von ShowMasr','مطلوب تصميم لوجو من شومصر':'Logo-Design von ShowMasr','لم يُحدَّد بعد':'noch nicht festgelegt',
      'ملاحظات: ':'Notizen: ','سعر البند: ':'Positionspreis: ','المنتجات: ':'Produkte: ','الإجمالي: ':'Summe: ',' ج.م':' EGP',
      'سعر البند: يحدّده فريق المبيعات حسب المقاس':'Positionspreis: wird vom Vertrieb für das Sondermaß bestätigt',
      'سعر البند: غير مسجّل، ويؤكّده فريق المبيعات':'Positionspreis: nicht erfasst, der Vertrieb bestätigt ihn',
      'توجد بنود بمقاس خاص تُسعَّر بعرض سعر.':'Einige Positionen sind Sondermaß — Preis auf Anfrage.',
      'أي تكلفة غير مشمولة — الطباعة في البنود السادة، أو التصميم، أو الشحن — تُضاف على حدة ويتم الاتفاق عليها على واتساب قبل التنفيذ.':'Jede nicht enthaltene Kostenposition — Druck bei unbedruckten Artikeln, Design oder Versand — kommt separat hinzu und wird vor Produktionsbeginn über WhatsApp vereinbart.',
      'السعر المذكور هو سعر البند بالمواصفات المختارة، وتُضاف تكلفة الطباعة والتصميم على حدة.':'Der genannte Preis ist der Preis des Artikels mit den gewählten Spezifikationen; Druck- und Designkosten kommen separat hinzu.'}
  };
  var EXTRA={"الطباعة: ساده": {"en": "Print: plain", "fr": "Impression : unie", "de": "Druck: einfarbig"}, "جاي منين: ": {"en": "Came from: ", "fr": "Venu de : ", "de": "Herkunft: "}, "كود الطلب: ": {"en": "Order code: ", "fr": "Code de commande : ", "de": "Bestellcode: "}, "نوع العميل: عميل مسجل دخول": {"en": "Customer type: logged-in customer", "fr": "Type de client : client connecté", "de": "Kundentyp: angemeldeter Kunde"}, "نوع العميل: زائر": {"en": "Customer type: guest", "fr": "Type de client : invité", "de": "Kundentyp: Gast"}, "جاي منين: — (زائر، مفيش مصدر)": {"en": "Came from: — (guest, no source)", "fr": "Venu de : — (invité, aucune source)", "de": "Herkunft: — (Gast, keine Quelle)"}, "غير محدد": {"en": "not specified", "fr": "non précisé", "de": "nicht angegeben"}, "العربون المطلوب: ٥٠٪ من قيمة الطلب — يُدفع لتأكيد التنفيذ": {"en": "Deposit: 50% of the order value — paid to confirm production", "fr": "Acompte : 50 % de la valeur de la commande — versé pour confirmer la production", "de": "Anzahlung: 50 % des Bestellwerts — zahlbar zur Bestätigung der Produktion"}, "الطباعة: مطبوع": {"en": "Print: printed", "fr": "Impression : imprimé", "de": "Druck: bedruckt"}, "الملف: ": {"en": "File: ", "fr": "Fichier : ", "de": "Datei: "}, "اللوجو: ": {"en": "Logo: ", "fr": "Logo : ", "de": "Logo: "}, "التصميم: لديّ التصميم": {"en": "Design: I have the design", "fr": "Design : j’ai le design", "de": "Design: Design liegt vor"}, "التصميم: تصميم لوجو": {"en": "Design: logo design", "fr": "Design : création de logo", "de": "Design: Logo-Design"}, "التصميم: تصميم": {"en": "Design: design", "fr": "Design : création", "de": "Design: Design"}, "التصميم: لم يُحدَّد بعد": {"en": "Design: not set yet", "fr": "Design : pas encore défini", "de": "Design: noch nicht festgelegt"}, "السعر المذكور هو سعر البند بالمواصفات المختارة، وتُضاف تكلفة الطباعة والتصميم على حدة.": {"en": "The stated price is the price of the item with the selected specifications; printing and design costs are added separately.", "fr": "Le prix indiqué est celui de l’article avec les spécifications choisies ; les frais d’impression et de design sont ajoutés séparément.", "de": "Der genannte Preis ist der Preis des Artikels mit den gewählten Spezifikationen; Druck- und Designkosten kommen separat hinzu."}};
  try{ TBL.en['الموقع']='website'; TBL.fr['الموقع']='site web'; TBL.de['الموقع']='Website';
       TBL.en['التطبيق']='app'; TBL.fr['التطبيق']='application'; TBL.de['التطبيق']='App'; }catch(e){}
  function locLine(line,L){
    if(!L||L==='ar') return line;
    var t=TBL[L]; if(!t) return line;
    if(t[line]) return t[line];
    for(var _k in EXTRA){ if(line.indexOf(_k)===0&&EXTRA[_k][L]){ var _rest=line.slice(_k.length); var _tv=t[_rest.trim()]||_rest.split(' · ').map(function(_p){return t[_p.trim()]||_p;}).join(' · '); return EXTRA[_k][L]+_tv.replace(/ ج\.م/g,' EGP'); } }
    var UN={'بوكس':{en:'box',fr:'boîte',de:'Box'},'شنطة':{en:'bag',fr:'sac',de:'Tasche'},'كيس':{en:'bag',fr:'sachet',de:'Beutel'},
      'قطعة':{en:'piece',fr:'pièce',de:'Stück'},'استيكر':{en:'sticker',fr:'autocollant',de:'Aufkleber'},'تيكت':{en:'ticket',fr:'ticket',de:'Ticket'},
      'كارت':{en:'card',fr:'carte',de:'Karte'},'ورقة':{en:'sheet',fr:'feuille',de:'Blatt'},'فرخ':{en:'sheet',fr:'feuille',de:'Bogen'},
      'متر':{en:'m',fr:'m',de:'Meter'},'كوب':{en:'cup',fr:'gobelet',de:'Becher'},'رول':{en:'roll',fr:'rouleau',de:'Rolle'},
      'علبة':{en:'box',fr:'boîte',de:'Schachtel'},'بروشور':{en:'brochure',fr:'brochure',de:'Broschüre'},'كتالوج':{en:'catalogue',fr:'catalogue',de:'Katalog'},
      'رزمة':{en:'ream',fr:'rame',de:'Ries'},'بكرة':{en:'roll',fr:'rouleau',de:'Rolle'}};
    var keys=Object.keys(t).sort(function(a,b){ return b.length-a.length; });
    for(var i=0;i<keys.length;i++){ var k=keys[i]; if(line.indexOf(k)===0){ var raw=line.slice(k.length); var rest=(t[raw.trim()]||raw).replace(/ ج\.م/g,' EGP').replace(/(بوكس|شنطة|كيس|قطعة|استيكر|تيكت|كارت|ورقة|فرخ|متر|كوب|رول|علبة|بروشور|كتالوج|رزمة|بكرة)/g,function(m){ return (UN[m]&&UN[m][L])||m; }); return t[k]+rest; } }
    if(line===sepLine()) return line;
    return line.replace(/ ج\.م/g,' EGP').replace(/\b(بوكس|شنطة|كيس|قطعة|استيكر|تيكت|كارت|ورقة|فرخ|متر|كوب|رول|علبة|بروشور|كتالوج|رزمة|بكرة)\b/g,function(m){ return (UN[m]&&UN[m][L])||m; });
  }
  function cartWaText(o){
  /* المصدر الموحّد للنص المعتمد: الموقع واللوحة والتطبيقات كلهم بيقروا من هنا.
     الصيغة دي مطابقة للمرجع القديم (1.13.98) بالحرف: سطر اللوجو في الهيدر، «الطباعة: مطبوع — …»،
     «الملف: …»، وجملة السادة الأخيرة. */
  if(window.SM_ORDER_TEXT&&window.SM_ORDER_TEXT!==cartWaText) return window.SM_ORDER_TEXT(o);
  o=o||{}; const its=o.items||[]; const L=[];
  /* 2026-12-31: الكود بقى في سطر لوحده «كود الطلب» زي النص المعتمد */
  L.push('طلب جديد من شومصر');
  if(o.name) L.push('الاسم: '+o.name);
  if(o.phone) L.push('الموبايل: '+ltrRun(o.phone));
  if(o.address) L.push('التوصيل: '+o.address);
  /* 2026-12-31 (قرار محمود): المصدر وكود الطلب ونوع العميل قبل تفاصيل البنود */
  L.push('جاي منين: '+(String(o.source||'').trim()||'غير محدد'));
  L.push('كود الطلب: '+(o.id?ltrRun(o.id):'—'));
  /* 2026-12-31 (محمود): مفيش أي كلام عن المسح في الرسالة — الحذف بيدوي منه هو */
  L.push(o.guest?'نوع العميل: زائر':'نوع العميل: عميل مسجل دخول');
  L.push('عدد البنود: '+ltrRun(its.length));
  /* منتج مطبوع-بس (print_mode=print_only) بيتطبع من غير ما العميل يختار طباعة،
     فمينفعش يتعامل كسادة ونطبع سطر سعر السادة تحته */
  var _pm=function(l){ return String((l&&l.print_mode)||'').trim().toLowerCase(); };
  var printed=function(l){ return canPrint(l)||((_pm(l)==='print_only'||_pm(l)==='printed_only')&&l.print_enabled!==false)||(l&&l.print_required===true&&_pm(l)!=='plain_only'); };
  var anyPrintHdr=its.some(printed);
  var anyFileHdr=its.some(function(l){ return canPrint(l)&&(l.file||(l.files&&l.files.length)); });
  L.push(anyPrintHdr ? (anyFileHdr ? 'اللوجو: مع الطلب' : 'اللوجو: لم يُرسَل بعد') : 'اللوجو: غير مطلوب');
  L.push(sepLine());
  var sum=0, ask=false, anyPrint=false;
  its.forEach(function(l,i){
    var qty=Number(l.qty)||0, price=Number(l.price)||0, per=Number(l.per)>0?Number(l.per):1;
    var lineTotal=price>0?(function(){
      /* 2026-12-28: نفس قاعدة الموقع — العرض المختار هو اللي يحكم (الكمية ÷ خطوة العرض) × سعر العرض */
      var tq=Number(l.tier_q)||0, tt=Number(l.tier_t)||0;
      if(tq>0&&tt>0&&qty>0) return Math.round((qty/tq*tt)*100)/100;
      return lotTotal(price,per,qty);
    })():(Number(l.line_total||l.total)||0);
    var nm=String(l.custom?l.name:(l.name+(l.material_name?(' — '+l.material_name):'')));
    L.push((i+1)+') '+sizeSafe(nm));
    if(l.custom){
      L.push('مقاس مخصوص: '+ltrRun(l.custom_size||''));
      if(l.custom_specs) L.push('المواصفات: '+l.custom_specs);
    } else {
      var sz=l.size?String(l.size).trim():'';
      if(sz) L.push('المقاس: '+ltrRun(sz));
    }
    L.push('الكمية: '+ltrRun(qty)+' '+String(l.unit||'قطعة').trim());
    if(l.print_on&&canPrint(l)){
      anyPrint=true;
      var note=String(l.print_note||'').trim();
      var pl='الطباعة: مطبوع';
      if(note) pl+=' — '+note;
      else if(!String(l.print_color_name||'').trim() && Number(l.print_colors)>0) pl+=' — '+(Number(l.print_colors)===1?'لون واحد':l.print_colors+' ألوان');
      if(Number(l.print_faces)===2&&!/وجه/.test(note)) pl+=' — وجهين';
      L.push(pl);
      /* اللون سطر لوحده — وبيتكتب زي ما العميل كتبه، ولو مفيش لون مفيش سطر */
      var _cn=String(l.print_color_name||'').trim();
      if(_cn) L.push('اللون: '+_cn);
      /* قرار المالك ٢٧ ديسمبر: مفيش رفع ملف في المسار — التصميم على واتساب دايمًا.
         بنسيب سطر الملف بس لو البند قديم وعليه ملف فعلًا. */
      var fns=(l.files&&l.files.length)?l.files.map(function(x){ return x.name; }).join('، '):(l.file||'');
      if(fns) L.push('الملف: '+fns);
      else L.push('يُرسَل ملف التصميم عبر واتساب مع الطلب.');
      var furl=String(l.file_url||signedCache[l.file_path]||l.signed_url||'').trim();
      if(/^https?:\/\//i.test(furl)) L.push(furl);
    }
    else if(!printed(l)){ L.push('الطباعة: ساده'); }
    /* الساده: مفيش سطر طباعة ولا لون ولا ملف ولا تصميم — البند بيتكتب زي ما العميل طلبه */
    if(l.notes) L.push('ملاحظات: '+String(l.notes).slice(0,300));
    if(price>0||lineTotal>0) L.push('سعر البند: '+money(lineTotal)+' ج.م');
    else { L.push('سعر البند: غير مسجّل، ويؤكّده فريق المبيعات'); ask=true; }
    if(price>0) sum+=lineTotal;
    L.push(sepLine());
  });
  var total=sum>0?sum:((o.total!=null&&Number(o.total)>0)?Number(o.total):0);
  L.push('المنتجات: '+money(total)+' ج.م');
  L.push('الإجمالي: '+money(total)+' ج.م');
  if(ask) L.push('توجد بنود بمقاس خاص تُسعَّر بعرض سعر.');
  /* ٢٧ ديسمبر: استكمال القالب — تكلفة الطباعة والتصميم، الشحن وطريقته، السعر النهائي، والعربون */
  if(anyPrint || its.some(function(l){ return !!l.custom; })) L.push('تكلفة الطباعة والتصميم: تُحدد من فريق المبيعات حسب الشكل المطلوب، وتُضاف على الفاتورة.');
  /* 2026-12-31: سطر الشحن اتشال — العميل ماختارش طريقة استلام، والطريقة بتتحدد مع المبيعات. */
  L.push('أي تكلفة غير مشمولة تُضاف على حدة ويتم الاتفاق عليها على واتساب قبل التنفيذ.');
  L.push('العربون: ٥٠٪ من إجمالي الطلب بعد إضافة تكلفة الطباعة، يُدفع لتأكيد التنفيذ.');
  /* 2026-12-31: رقم العربون اتشال — تكلفة الطباعة لسه مش محسوبة فالرقم هيزيد بعدين. */
  if(!anyPrint && !its.some(printed)) L.push('السعر المذكور هو سعر البند بالمواصفات المختارة، وتُضاف تكلفة الطباعة والتصميم على حدة.');
  var _L=curLang();
  return (_L==='ar'?L:L.map(function(x){ return locLine(x,_L); })).join('\n');
}
  /* من صف الطلب في الداتا لشكل البنود اللي الباني بيفهمه */
  function fromOrder(o,items,contact){
    o=o||{}; items=items||[]; contact=contact||null;
    var phone=o.customer_phone||(contact&&contact.phone)||o.phone||'';
    var address=o.address||(contact&&contact.address)||'';
    /* 2026-12-31 (محمود): اللوحة كانت بتطلع «عميل مسجل دخول» لكل طلب و«غير محدد» للمصدر،
       لأن guest/source مكانوش بيتبعتوا أصلًا. الزائر = الطلب اللي مالوش user_id. */
    return cartWaText({id:o.id,name:o.customer_name||o.name||'',phone:phone,address:address,
      guest:!o.user_id,source:(o.src_campaign||o.source||''),
      total:(o.subtotal!=null?o.subtotal:(o.est_total!=null?o.est_total:null)),
      items:items.map(function(it){
        var q=Number(it.qty)||0, p=null;
        if(it.price!=null&&Number(it.price)>0) p=Number(it.price);
        else if(it.unit_price!=null&&Number(it.unit_price)>0) p=Number(it.unit_price);
        else if(it.tier_price!=null&&q>0) p=Number(it.tier_price)/q;
        else if(it.line_total!=null&&q>0) p=Number(it.line_total)/q;
        return {name:it.name||it.product_name,qty:it.qty,unit:it.unit||it.qty_unit,price:p,per:(it.per!=null?it.per:1),
          print_on:!!it.print_on,print_note:(it.print_note!=null?it.print_note:it.print_option_name),
          print_enabled:(it.print_enabled===false?false:it.print_enabled),
          print_mode:it.print_mode||null,
          file:(it.file||it.file_name),material_name:it.material_name,
          design_service:it.design_service,design_choice:(it.design_choice||it.design),
          file_url:(it.file_url||it.signed_url||''),file_path:(it.file_path||it.file),size:it.size,
          custom:!!it.custom,custom_size:it.custom_size,custom_specs:it.custom_specs};
      })});
  }
  window.SM_ORDER_TEXT=cartWaText;
  window.SM_ORDER_TEXT_FROM_ORDER=fromOrder;
  window.SM_ORDER_TEXT_SIGN=prepItems;
  window.SM_ORDER_TEXT_HELPERS={money:money,ltrRun:ltrRun,sizeSafe:sizeSafe,canPrint:canPrint,sepLine:sepLine};
})();
