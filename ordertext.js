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
  var designLine=function(l){
    if(l.design_service==='ready'||l.design==='ready') return 'جاهز عندي';
    if(l.design_service||l.design) return 'مطلوب تصميم من شومصر';
    return 'جاهز عندي';
  };
  function cartWaText(o){
  /* المصدر الموحّد للنص المعتمد: ordertext.js (نفس الملف بيستخدمه الموقع واللوحة) */
  if(window.SM_ORDER_TEXT&&window.SM_ORDER_TEXT!==cartWaText) return window.SM_ORDER_TEXT(o);
  o=o||{}; const its=o.items||[]; const L=[];
  L.push('طلب جديد من شومصر'+(o.id?(' — '+ltrRun(o.id)):''));
  if(o.name) L.push('الاسم: '+o.name);
  if(o.phone) L.push('الموبايل: '+ltrRun(o.phone));
  if(o.address) L.push('التوصيل: '+o.address);
  L.push('عدد البنود: '+ltrRun(its.length));
  /* اللوجو: من البنود اللي منتجها بيقبل طباعة فعلاً */
  var anyPrintPre=its.some(function(l){ return canPrint(l); });
  var anyFile=its.some(function(l){ return canPrint(l)&&l.file; });
  L.push('اللوجو: '+(anyPrintPre?(anyFile?'مع الطلب':'لسه ما اتبعتش'):'مش مطلوب'));
  L.push(sepLine());
  var sum=0, ask=false, anyPrint=false;
  its.forEach(function(l,i){
    var qty=Number(l.qty)||0, price=Number(l.price)||0, per=Number(l.per)>0?Number(l.per):1;
    var lineTotal=price>0?lotTotal(price,per,qty):(Number(l.line_total||l.total)||0);
    L.push((i+1)+') '+sizeSafe(l.custom?l.name:(l.name+(l.material_name?(' — '+l.material_name):''))));
    if(l.custom){
      L.push('مقاس مخصوص: '+ltrRun(l.custom_size||''));
      if(l.custom_specs) L.push('المواصفات: '+l.custom_specs);
      L.push('الكمية: '+ltrRun(qty)+' '+String(l.unit||'قطعة').trim());
      L.push('سعر البند: المبيعات هتبلغك بيه على حسب المقاس');
      ask=true;
    } else {
      var sz=sizeOf(l);
      if(sz) L.push('المقاس: '+ltrRun(sz));
      L.push('الكمية: '+ltrRun(qty)+' '+String(l.unit||'قطعة').trim());
      if(l.print_on&&canPrint(l)){
        anyPrint=true;
        L.push('الطباعة: '+(l.print_note||'لوجو لون واحد وجه واحد'));
        L.push('التصميم: '+designLine(l));
        L.push('الملف: '+(l.file?String(l.file):'لسه ما اتبعتش'));
      }
      if(price>0||lineTotal>0) L.push('سعر البند: '+money(lineTotal)+' ج.م');
      else { L.push('سعر البند: السعر مش متسجل على البند ده، المبيعات هتأكده'); ask=true; }
      if(price>0) sum+=lineTotal;
    }
    L.push(sepLine());
  });
  /* مجموع البنود هو الأصل — بنستخدم إجمالي السيرفر بس لو البنود مش مسعّرة */
  var total=sum>0?sum:((o.total!=null&&Number(o.total)>0)?Number(o.total):0);
  L.push('المنتجات: '+money(total)+' ج.م');
  L.push('الإجمالي المبدئي: '+money(total)+' ج.م');
  /* بند من غير سعر (مقاس مخصوص أو منتج لسه مسعّرش): الطلب لازم يبان إن فيه بند مستني عرض سعر */
  if(ask) L.push('في بنود حسب المقاس — سعرها بيتحدد بعرض سعر.');
  L.push('السعر النهائي بيتأكد مع فريق شومصر قبل التنفيذ.');
  if(anyPrint) L.push('السعر ده سادة. تكلفة الطباعة والتصميم بتتحسب من فريق المبيعات وبتتضاف على فاتورتك حسب الشكل المطلوب.');
  return L.join('\n');
}
  /* من صف الطلب في الداتا لشكل البنود اللي الباني بيفهمه */
  function fromOrder(o,items,contact){
    o=o||{}; items=items||[]; contact=contact||null;
    var phone=o.customer_phone||(contact&&contact.phone)||o.phone||'';
    var address=o.address||(contact&&contact.address)||'';
    return cartWaText({id:o.id,name:o.customer_name||o.name||'',phone:phone,address:address,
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
          design_service:it.design_service,size:it.size,
          custom:!!it.custom,custom_size:it.custom_size,custom_specs:it.custom_specs};
      })});
  }
  window.SM_ORDER_TEXT=cartWaText;
  window.SM_ORDER_TEXT_FROM_ORDER=fromOrder;
  window.SM_ORDER_TEXT_HELPERS={money:money,ltrRun:ltrRun,sizeSafe:sizeSafe,canPrint:canPrint,sepLine:sepLine};
})();
