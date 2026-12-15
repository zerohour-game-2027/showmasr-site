(function(){
const SK='sm_web_sess';
const SB_URL='https://lxurfcqzxcszkodlatls.supabase.co';
const SB_KEY='sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
function sess(){ try{ return JSON.parse(localStorage.getItem(SK)||'null'); }catch(e){ return null; } }
function save(j){ localStorage.setItem(SK, JSON.stringify({access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Math.floor(Date.now()/1000)+(j.expires_in||3600),user:j.user})); }
function clear(){ localStorage.removeItem(SK); }
function uid(){ const s=sess(); return s&&s.user?s.user.id:null; }
function email(){ const s=sess(); return s&&s.user?s.user.email:null; }
async function call(path,opts){
  opts=opts||{};
  const s=sess();
  const h={'apikey':SB_KEY,'Content-Type':'application/json'};
  h['Authorization']='Bearer '+((opts.auth!==false&&s&&s.access_token)?s.access_token:SB_KEY);
  const r=await fetch(SB_URL+path,{method:opts.method||'GET',headers:Object.assign(h,opts.headers||{}),body:opts.body});
  const txt=await r.text(); let j=null; try{ j=txt?JSON.parse(txt):null; }catch(e){ j=txt; }
  if(!r.ok){ const m=(j&&(j.msg||j.message||j.error_description||j.error))||('HTTP '+r.status); throw new Error(m); }
  return j;
}
async function signUp(mail,pw,name,phone){
  const j=await call('/auth/v1/signup',{auth:false,method:'POST',body:JSON.stringify({email:mail,password:pw,data:{name:name,phone:phone}})});
  if(j&&j.access_token) save(j); return j;
}
async function signIn(mail,pw){
  const j=await call('/auth/v1/token?grant_type=password',{auth:false,method:'POST',body:JSON.stringify({email:mail,password:pw})});
  save(j); return j;
}
async function signOut(){ try{ await call('/auth/v1/logout',{method:'POST'}); }catch(e){} clear(); }
async function resolveEmail(ident){
  var r=await call('/rest/v1/rpc/resolve_login',{auth:false,method:'POST',body:JSON.stringify({ident:String(ident||'').trim()})});
  var m=null;
  if(typeof r==='string'){ try{ m=JSON.parse(r); }catch(e){ m=r; } } else { m=r; }
  if(m && typeof m==='object' && m.email) return m.email;
  if(typeof m==='string' && m.indexOf('@')>0) return m;
  return '';
}
async function signInIdent(ident,pw){
  var mail=String(ident||'').trim();
  if(mail.indexOf('@')<0){
    var r=await resolveEmail(mail);
    if(!r) throw new Error('مفيش حساب بالرقم أو الاسم ده');
    mail=r;
  }
  return await signIn(mail,pw);
}
async function requestPasswordHelp(ident){
  return await call('/rest/v1/rpc/request_password_help',{auth:false,method:'POST',body:JSON.stringify({ident:String(ident||'').trim()})});
}
async function redeemResetCode(ident,code,newPassword){
  return await call('/rest/v1/rpc/redeem_reset_code',{auth:false,method:'POST',body:JSON.stringify({ident:String(ident||'').trim(),code:String(code||'').trim(),new_password:newPassword})});
}
const CART='sm_web_cart';
function cart(){ try{ return JSON.parse(localStorage.getItem(CART)||'[]'); }catch(e){ return []; } }
function saveCart(c){ localStorage.setItem(CART,JSON.stringify(c)); }
function addToCart(p,qty){ const c=cart(); const i=c.findIndex(x=>x.id===p.id);
  const line={id:p.id,name:p.name,unit:p.qty_unit||'قطعة',price:window.SM.priceOf(p),qty:Number(qty)||Number(p.min_qty)||1};
  if(i>=0) c[i].qty=line.qty; else c.push(line); saveCart(c); return c.length; }
function setQty(id,q){ const c=cart(); const i=c.findIndex(x=>x.id===id); if(i<0) return; c[i].qty=Number(q)||1; saveCart(c); }
function removeLine(id){ saveCart(cart().filter(x=>x.id!==id)); }
function cartTotal(){ return cart().reduce((s,l)=>s+l.price*l.qty,0); }
async function placeOrder(customer){
  const s=sess(); if(!s) throw new Error('سجّل دخول الأول');
  const c=cart(); if(!c.length) throw new Error('السلة فاضية');
  const subtotal=cartTotal();
  const rows=await call('/rest/v1/orders',{method:'POST',headers:{'Prefer':'return=representation'},
    body:JSON.stringify({user_id:s.user.id,customer_name:customer.name,customer_phone:customer.phone,notes:customer.address,item_count:c.length,subtotal:subtotal,status:'sent'})});
  const o=Array.isArray(rows)?rows[0]:rows; if(!o||!o.id) throw new Error('الطلب ما اتسجلش');
  const items=c.map((l,i)=>({order_id:o.id,position:i+1,product_id:l.id,product_name:l.name,qty:l.qty,qty_unit:l.unit,unit_price:l.price,line_total:Math.round(l.price*l.qty*100)/100}));
  await call('/rest/v1/order_items',{method:'POST',body:JSON.stringify(items)});
  saveCart([]); return o;
}
async function myAddress(){
  const s=sess(); if(!s) return null;
  const r=await call('/rest/v1/sm_customer_private?select=*&user_id=eq.'+s.user.id);
  return (Array.isArray(r)&&r.length)?r[0]:null;
}
async function saveAddress(ad){
  const s=sess(); if(!s) throw new Error('سجّل دخول الأول');
  const row={user_id:s.user.id,governorate:ad.governorate||null,area:ad.area||null,street:ad.street||null,building:ad.building||null,updated_at:new Date().toISOString()};
  const r=await call('/rest/v1/sm_customer_private',{method:'POST',headers:{'Prefer':'resolution=merge-duplicates,return=representation'},body:JSON.stringify([row])});
  return r;
}
async function myOrders(){
  const s=sess(); if(!s) return [];
  return await call('/rest/v1/orders?select=*,order_items(*)&user_id=eq.'+s.user.id+'&order=created_at.desc&limit=50');
}
function require_(){ if(!sess()){ location.replace('gate.html'); return false; } return true; }
window.AUTH={require:require_,sess,signUp,signIn,signInIdent,resolveEmail,requestPasswordHelp,redeemResetCode,signOut,uid,email,cart,saveCart,addToCart,setQty,removeLine,cartTotal,placeOrder,myOrders,myAddress,saveAddress};

})();
