"use client";

import {useEffect,useRef,useState} from "react";
import type {FormEvent} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
import {formatINR} from "@/lib/store";

declare global {
 interface Window {
  turnstile?: {
   render:(container:HTMLElement,options:Record<string,unknown>)=>string;
   reset:(widgetId?:string)=>void;
   remove:(widgetId:string)=>void;
  };
 }
}

type Mode="login"|"register";
type CustomerProfile={user_id:string;full_name:string;phone:string;address:string;pincode:string};
type CustomerOrder={id:string;order_number:string;status:string;payment_status:string;payment_method:string;total_amount:number;currency:string;items:any[];shipping_address:any;created_at:string;expected_delivery_date:string|null};
type Product={id:string;name:string;slug:string;price:number;image_url:string;category:string};

const siteKey=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY||"";
function normalizePhone(value:string){
 const digits=value.replace(/\D/g,"");
 if(digits.length===10)return "+91"+digits;
 if(digits.length===12&&digits.startsWith("91"))return "+"+digits;
 throw new Error("Enter a valid 10-digit Indian mobile number.");
}
// Supabase Phone Auth requires an SMS provider. NIRAV uses the Email/Password
// provider internally with a deterministic private identifier so shoppers still
// enter only their phone number and password. No email is sent when confirmations
// are disabled in Supabase Auth.
function phoneLoginEmail(phone:string){
 const digits=phone.replace(/\D/g,"");
 // Private Supabase Auth identifier only. Customers never enter this address.
 // The provider's email confirmation must be OFF, so Supabase creates the
 // password account immediately and sends no verification email.
 return "nirav-customer-"+digits+"@gmail.com";
}
function prettyStatus(value:string){return String(value||"pending").replace(/[_-]/g," ").replace(/\b\w/g,c=>c.toUpperCase());}

export default function AccountPage(){
 const captchaRef=useRef<HTMLDivElement|null>(null);
 const widgetIdRef=useRef<string|null>(null);
 const [mode,setMode]=useState<Mode>("login");
 const [screen,setScreen]=useState<"auth"|"dashboard">("auth");
 const [phone,setPhone]=useState("");
 const [password,setPassword]=useState("");
 const [confirmPassword,setConfirmPassword]=useState("");
 const [fullName,setFullName]=useState("");
 const [address,setAddress]=useState("");
 const [pincode,setPincode]=useState("");
 const [captchaToken,setCaptchaToken]=useState("");
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [customer,setCustomer]=useState<any>(null);
 const [profile,setProfile]=useState<CustomerProfile|null>(null);
 const [orders,setOrders]=useState<CustomerOrder[]>([]);
 const [wishlist,setWishlist]=useState<Product[]>([]);
 const [profileEditing,setProfileEditing]=useState(false);

 function resetCaptcha(){
  setCaptchaToken("");
  if(widgetIdRef.current&&window.turnstile)window.turnstile.reset(widgetIdRef.current);
 }

 async function loadDashboard(user:any,client:any){
  setCustomer(user);
  setError("");
  setLoading(true);
  try{
   // Merge any guest wishlist saved on this browser into the signed-in customer's account.
   let localItems:any[]=[];
   try{localItems=JSON.parse(localStorage.getItem("nirav-wishlist")||"[]");}catch{localItems=[];}
   const localIds=Array.from(new Set(localItems.map(item=>String(item?.id||"")).filter(Boolean)));
   if(localIds.length){
    const {data:validProducts}=await client.from("products").select("id").in("id",localIds).eq("is_active",true);
    const validIds=(validProducts||[]).map((item:any)=>String(item.id));
    if(validIds.length){
     await client.from("customer_wishlist").upsert(validIds.map((productId:string)=>({user_id:user.id,product_id:productId})),{onConflict:"user_id,product_id"});
    }
   }

   const [profileResult,ordersResult,wishlistResult]=await Promise.all([
    client.from("customer_profiles").select("*").eq("user_id",user.id).maybeSingle(),
    client.from("orders").select("id,order_number,status,payment_status,payment_method,total_amount,currency,items,shipping_address,created_at,expected_delivery_date").eq("user_id",user.id).order("created_at",{ascending:false}).limit(50),
    client.from("customer_wishlist").select("product_id").eq("user_id",user.id)
   ]);
   if(profileResult.error)throw profileResult.error;
   if(ordersResult.error)throw ordersResult.error;
   if(wishlistResult.error)throw wishlistResult.error;

   const savedProfile=profileResult.data as CustomerProfile|null;
   setProfile(savedProfile);
   setFullName(savedProfile?.full_name||String(user.user_metadata?.full_name||""));
   setAddress(savedProfile?.address||"");
   setPincode(savedProfile?.pincode||"");

   const orderRows=(ordersResult.data||[]) as CustomerOrder[];
   setOrders(orderRows);

   const wishlistIds=(wishlistResult.data||[]).map((row:any)=>String(row.product_id));
   let savedProducts:Product[]=[];
   if(wishlistIds.length){
    const productResult=await client.from("products").select("id,name,slug,price,image_url,category").in("id",wishlistIds).eq("is_active",true);
    if(productResult.error)throw productResult.error;
    savedProducts=(productResult.data||[]) as Product[];
   }
   setWishlist(savedProducts);
   localStorage.setItem("nirav-wishlist",JSON.stringify(savedProducts));
   setScreen("dashboard");
  }catch(err:any){
   setError(err?.message||"Could not load your NIRAV account.");
  }finally{
   setLoading(false);
  }
 }

 useEffect(()=>{
  const params=new URLSearchParams(window.location.search);
  if(params.get("mode")==="register")setMode("register");
  if(params.get("reason")==="wishlist")setNotice("Create your NIRAV account to keep your wishlist saved across devices.");
 },[]);

 useEffect(()=>{
  if(!siteKey||screen!=="auth")return;
  let script:HTMLScriptElement|null=null;
  let onLoad:(()=>void)|null=null;
  const renderWidget=()=>{
   if(!window.turnstile||!captchaRef.current||widgetIdRef.current)return;
   widgetIdRef.current=window.turnstile.render(captchaRef.current,{
    sitekey:siteKey,
    theme:"light",
    size:"flexible",
    callback:(token:string)=>{setCaptchaToken(token);setError("");},
    "expired-callback":()=>setCaptchaToken(""),
    "error-callback":()=>{setCaptchaToken("");setError("Security check could not load. Refresh the page and try again.");}
   });
  };
  if(window.turnstile)renderWidget();
  else{
   const existing=document.getElementById("nirav-turnstile-script") as HTMLScriptElement|null;
   if(existing){script=existing;onLoad=renderWidget;existing.addEventListener("load",onLoad);}
   else{
    script=document.createElement("script");
    script.id="nirav-turnstile-script";
    script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async=true;script.defer=true;script.onload=renderWidget;
    document.head.appendChild(script);
   }
  }
  return()=>{
   if(script&&onLoad)script.removeEventListener("load",onLoad);
   if(widgetIdRef.current&&window.turnstile){window.turnstile.remove(widgetIdRef.current);widgetIdRef.current=null;}
  };
 },[screen,mode]);

 useEffect(()=>{
  let active=true;
  const client=createClient();
  client.auth.getSession().then(async({data,error:sessionError})=>{
   if(!active)return;
   if(sessionError){setError(sessionError.message);setLoading(false);return;}
   if(data.session?.user){await loadDashboard(data.session.user,client);}
   else setLoading(false);
  });
  return()=>{active=false;};
 },[]);

 async function login(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setError("");setNotice("");
  if(!captchaToken){setError("Complete the CAPTCHA security check.");setBusy(false);return;}
  try{
   const client=createClient();
   const normalized=normalizePhone(phone);
   const {data,error}=await client.auth.signInWithPassword({
    email:phoneLoginEmail(normalized),
    password,
    options:{captchaToken}
   });
   if(error)throw error;
   if(!data.user||!data.session)throw new Error("Login did not create a session. Check your mobile number and password.");
   await loadDashboard(data.user,client);
  }catch(err:any){
   setError(err?.message||"Unable to sign in. Check your mobile number and password.");
  }finally{setBusy(false);resetCaptcha();}
 }

 async function register(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setError("");setNotice("");
  if(!captchaToken){setError("Complete the CAPTCHA security check.");setBusy(false);return;}
  if(password.length<8){setError("Choose a password with at least 8 characters.");setBusy(false);return;}
  if(password!==confirmPassword){setError("The password and confirmation do not match.");setBusy(false);return;}
  if(!/^[1-9][0-9]{5}$/.test(pincode.trim())){setError("Enter a valid 6-digit Indian PIN code.");setBusy(false);return;}
  try{
   const client=createClient();
   const normalized=normalizePhone(phone);
   const {data,error}=await client.auth.signUp({
    email:phoneLoginEmail(normalized),
    password,
    options:{
     captchaToken,
     data:{full_name:fullName.trim(),phone:normalized,phone_login:true}
    }
   });
   if(error)throw error;
   if(!data.user)throw new Error("Supabase did not create the customer account.");
   if(!data.session){
    throw new Error("Supabase is still asking for email confirmation. In Supabase Dashboard, enable Email provider and turn OFF Confirm email to use phone-and-password accounts without email verification.");
   }
   const {error:profileError}=await client.from("customer_profiles").upsert({
    user_id:data.user.id,
    full_name:fullName.trim(),
    phone:normalized,
    address:address.trim(),
    pincode:pincode.trim(),
    updated_at:new Date().toISOString()
   },{onConflict:"user_id"});
   if(profileError)throw profileError;
   setNotice("Your NIRAV account has been created.");
   await loadDashboard(data.user,client);
  }catch(err:any){
   setError(err?.message||"Could not create your account. Please check the details and try again.");
  }finally{setBusy(false);resetCaptcha();}
 }

 async function saveProfile(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!customer)return;
  setBusy(true);setError("");setNotice("");
  try{
   if(!/^[1-9][0-9]{5}$/.test(pincode.trim()))throw new Error("Enter a valid 6-digit Indian PIN code.");
   const client=createClient();
   const normalized=customer.phone||customer.user_metadata?.phone||normalizePhone(phone);
   const {error}=await client.from("customer_profiles").upsert({
    user_id:customer.id,
    full_name:fullName.trim(),
    phone:normalized,
    address:address.trim(),
    pincode:pincode.trim(),
    updated_at:new Date().toISOString()
   },{onConflict:"user_id"});
   if(error)throw error;
   setProfile({user_id:customer.id,full_name:fullName.trim(),phone:normalized,address:address.trim(),pincode:pincode.trim()});
   setProfileEditing(false);
   setNotice("Your profile has been updated.");
  }catch(err:any){setError(err?.message||"Could not save your profile.");}
  finally{setBusy(false);}
 }

 async function removeWishlist(productId:string){
  if(!customer)return;
  const client=createClient();
  const {error}=await client.from("customer_wishlist").delete().eq("user_id",customer.id).eq("product_id",productId);
  if(error){setError(error.message);return;}
  const next=wishlist.filter(item=>item.id!==productId);
  setWishlist(next);
  localStorage.setItem("nirav-wishlist",JSON.stringify(next));
 }

 async function signOut(){
  setBusy(true);setError("");setNotice("");
  try{
   const client=createClient();
   const {error}=await client.auth.signOut();
   if(error)throw error;
   setCustomer(null);setProfile(null);setOrders([]);setWishlist([]);
   setPassword("");setConfirmPassword("");setScreen("auth");setMode("login");
   setNotice("You have signed out.");
  }catch(err:any){setError(err?.message||"Could not sign out.");}
  finally{setBusy(false);}
 }

 if(loading&&screen==="auth")return <main className="account-page account-auth-page"><div className="account-auth-loading">Loading your NIRAV account…</div></main>;

 return <main className="account-page account-auth-page">
  <header className="account-auth-header">
   <Link href="/" className="account-logo">NIRAV<small>Wear your worth</small></Link>
   <Link href="/products" className="account-auth-shop-link">Explore collections <span>↗</span></Link>
  </header>

  {screen==="auth"?<div className="account-auth-layout">
   <aside className="account-auth-intro">
    <span className="account-auth-kicker">NIRAV CUSTOMER ACCOUNT</span>
    <h1>Your jewellery.<br/>Your NIRAV.</h1>
    <p>Sign in to see your saved profile, order updates and wishlist. New customers can create an account in a few simple steps.</p>
    <div className="account-auth-benefits">
     <div><span>01</span><p><b>Order history</b><small>Keep your NIRAV purchases together.</small></p></div>
     <div><span>02</span><p><b>Saved details</b><small>Keep your delivery information ready for checkout.</small></p></div>
     <div><span>03</span><p><b>Your wishlist</b><small>Save favourite pieces to your account.</small></p></div>
    </div>
    <div className="account-auth-footnote">✧ Crafted with care. Delivered with trust.</div>
   </aside>

   <section className="account-auth-card">
    <div className="account-auth-mark">♢</div>
    <p className="eyebrow">MY NIRAV</p>
    <h2>{mode==="login"?"Welcome back":"Create your account"}</h2>
    <p className="account-auth-copy">{mode==="login"?"Sign in with your registered mobile number and password.":"Save your profile, orders and wishlist with a NIRAV account."}</p>
    <div className="account-auth-tabs">
     <button type="button" className={mode==="login"?"active":""} onClick={()=>{setMode("login");setError("");resetCaptcha();}}>Sign in</button>
     <button type="button" className={mode==="register"?"active":""} onClick={()=>{setMode("register");setError("");resetCaptcha();}}>Create account</button>
    </div>

    <form onSubmit={mode==="login"?login:register} className="account-auth-form">
     {mode==="register"&&<>
      <label>Full name<input value={fullName} onChange={e=>setFullName(e.target.value)} autoComplete="name" placeholder="Enter your full name" required/></label>
     </>}
     <label>Mobile number
      <div className="account-auth-phone"><span>+91</span><input type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} value={phone} onChange={e=>setPhone(e.target.value.replace(/\D/g,"").slice(0,10))} placeholder="10-digit mobile number" required/></div>
     </label>
     {mode==="register"&&<>
      <label>Delivery address <span className="account-optional">(optional)</span><textarea value={address} onChange={e=>setAddress(e.target.value)} autoComplete="street-address" placeholder="House / street / area"/></label>
      <label>PIN code<input value={pincode} onChange={e=>setPincode(e.target.value.replace(/\D/g,"").slice(0,6))} inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="6-digit PIN code" required/></label>
     </>}
     <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==="login"?"current-password":"new-password"} minLength={8} placeholder={mode==="login"?"Enter your password":"Create a password (8+ characters)"} required/></label>
     {mode==="register"&&<label>Confirm password<input type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} autoComplete="new-password" minLength={8} placeholder="Re-enter your password" required/></label>}
     <div className="account-auth-captcha">
      <span>Security verification</span>
      {siteKey?<div className="account-auth-turnstile" ref={captchaRef}/>:<div className="account-config-message">Cloudflare CAPTCHA site key is missing in Vercel.</div>}
     </div>
     {error&&<div className="account-auth-error" role="alert">{error}</div>}
     {notice&&<div className="account-auth-notice" role="status">{notice}</div>}
     <button className="account-auth-submit" type="submit" disabled={busy||!siteKey||!captchaToken}>{busy?(mode==="login"?"Signing in…":"Creating account…"):(mode==="login"?"Sign in securely":"Create NIRAV account")}</button>
    </form>
    <p className="account-auth-smallprint">{mode==="login"?"Forgot your password? Contact NIRAV customer care for account assistance.":"No email or OTP is requested. Your password protects future sign-ins."}</p>
   </section>
  </div>:<div className="account-dashboard">
   <section className="account-dashboard-top">
    <div><span className="account-auth-kicker">YOUR NIRAV ACCOUNT</span><h1>Hello, {profile?.full_name||fullName||"NIRAV customer"}</h1><p>Manage your details, orders and saved jewellery.</p></div>
    <button className="account-dashboard-signout" type="button" onClick={signOut} disabled={busy}>Sign out</button>
   </section>
   {error&&<div className="account-auth-error">{error}</div>}
   {notice&&<div className="account-auth-notice">{notice}</div>}
   <div className="account-dashboard-grid">
    <section className="account-dashboard-card">
     <div className="account-dashboard-card-heading"><div><span>PROFILE</span><h2>Your details</h2></div><button type="button" onClick={()=>setProfileEditing(!profileEditing)}>{profileEditing?"Cancel":"Edit"}</button></div>
     {profileEditing||!profile?<form className="account-auth-form" onSubmit={saveProfile}>
      <label>Full name<input value={fullName} onChange={e=>setFullName(e.target.value)} required/></label>
      <label>Mobile number<input value={profile?.phone||customer?.phone||""} readOnly/></label>
      <label>Delivery address (optional)<textarea value={address} onChange={e=>setAddress(e.target.value)}/></label>
      <label>PIN code<input value={pincode} onChange={e=>setPincode(e.target.value.replace(/\D/g,"").slice(0,6))} inputMode="numeric" maxLength={6} required/></label>
      <button className="account-auth-submit" disabled={busy}>Save details</button>
     </form>:<div className="account-profile-details">
      <div><small>FULL NAME</small><b>{profile.full_name}</b></div>
      <div><small>MOBILE NUMBER</small><b>{profile.phone}</b></div>
      <div><small>DELIVERY ADDRESS</small><b>{profile.address||"Not added"}</b></div>
      <div><small>PIN CODE</small><b>{profile.pincode}</b></div>
     </div>}
    </section>

    <section className="account-dashboard-card">
     <div className="account-dashboard-card-heading"><div><span>ORDERS</span><h2>Order history</h2></div><strong>{orders.length} order{orders.length===1?"":"s"}</strong></div>
     {orders.length?<div className="account-dashboard-orders">{orders.map(order=><article key={order.id}>
      <div className="account-dashboard-order-top"><div><small>{order.order_number}</small><span>{new Date(order.created_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span></div><b>{formatINR(Number(order.total_amount))}</b></div>
      <div className="account-dashboard-status"><span>Order: <b>{prettyStatus(order.status)}</b></span><span>Payment: <b>{prettyStatus(order.payment_status)}</b></span></div>
      <div className="account-dashboard-order-items">{(order.items||[]).map((item:any,index:number)=><div key={item.product?.id||index}><span>{item.product?.name||"Jewellery item"} × {Number(item.quantity||1)}</span><b>{formatINR(Number(item.product?.price||0)*Number(item.quantity||1))}</b></div>)}</div>
      {order.shipping_address&&<p className="account-dashboard-address"><b>Delivery:</b> {[order.shipping_address.address,order.shipping_address.city,order.shipping_address.pincode].filter(Boolean).join(", ")}</p>}
      {order.expected_delivery_date&&<p className="account-dashboard-address"><b>Expected delivery:</b> {new Date(order.expected_delivery_date).toLocaleDateString("en-IN")}</p>}
     </article>)}</div>:<div className="account-dashboard-empty"><h3>No account orders yet</h3><p>Orders placed while signed in will appear here. Guest orders made before account creation are not automatically transferred to protect customer privacy.</p><Link href="/products">Explore jewellery →</Link></div>}
    </section>

    <section className="account-dashboard-card account-dashboard-wishlist">
     <div className="account-dashboard-card-heading"><div><span>SAVED PIECES</span><h2>Your wishlist</h2></div><strong>{wishlist.length} saved</strong></div>
     {wishlist.length?<div className="account-dashboard-wishlist-grid">{wishlist.map(item=><article key={item.id}>
      <Link href={"/product/"+(item.slug||item.id)}><img src={item.image_url} alt={item.name}/></Link>
      <div><b>{item.name}</b><span>{formatINR(Number(item.price))}</span><div className="account-dashboard-wishlist-actions"><Link href={"/product/"+(item.slug||item.id)}>View</Link><button type="button" onClick={()=>removeWishlist(item.id)}>Remove</button></div></div>
     </article>)}</div>:<div className="account-dashboard-empty"><h3>Your wishlist is waiting</h3><p>Save jewellery you love and find it here whenever you sign in.</p><Link href="/products">Explore jewellery →</Link></div>}
    </section>
   </div>
  </div>}

  <footer className="account-auth-footer"><Link href="/">← Back to NIRAV</Link><span>© NIRAV · Wear your worth</span><Link href="/contact">Need help?</Link></footer>
 </main>;
}
