/* الرئيسية — قسم «الأكثر طلباً»: كل زيارة بترتيب عشوائي ومجموعة عشوائية من مخزون أوسع.
   النسخة الثابتة في الـHTML (٨ كروت) تفضل زي ما هي للبوت وللتحميل الأول،
   والجافاسكريبت بيعيد الترتيب ويغيّر المجموعة للزائر بس — الصفحة الثابتة مش بتتبني كل زيارة. */
(function(){
  var grid=document.getElementById('top'); if(!grid) return;
  if(!window.SM||!SM.api||!SM.card) return;
  var SEL='products?select=id,name,name_en,name_fr,name_de,images,base,opt1,cat,group_id,min_qty,qty_step,qty_unit,print_min,print_mode,print_enabled,tiers,qty_discounts,product_materials(name,active)&active=eq.true&parent_id=is.null&limit=90';
  function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function ok(x){
    if(!x||!x.id) return false;
    if(!(x.images||[]).length) return false;
    if(!SM.hasPrice(x)) return false;
    if((x.group_id||'')==='g-rollup') return false;
    if(/رول\s*اب/.test(x.name||'')) return false;
    return true;
  }
  SM.api(SEL).then(function(rows){
    rows=(rows||[]).filter(ok);
    if(rows.length<9) return;            /* لو الداتا أقل من كده، نسيب النسخة الثابتة زي ما هي */
    shuffle(rows);
    var seen={}, pick=[];
    for(var i=0;i<rows.length && pick.length<8;i++){
      var id=rows[i].id;
      if(seen[id]) continue;
      seen[id]=1; pick.push(rows[i]);
    }
    if(pick.length<8) return;
    grid.innerHTML=pick.map(function(x,i){ return SM.card(x,i,pick); }).join('');
    try{ if(window.SM_I18N&&SM_I18N.refresh) SM_I18N.refresh(); }catch(e){}
  }).catch(function(){});
})();
