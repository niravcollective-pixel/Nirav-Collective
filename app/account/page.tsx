"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";

declare global {
 interface Window {
  turnstile?: {
   render:(container:HTMLElement,options:Record<string,unknown>)=>string;
   reset:(widgetId?:string)=>void;
   remove:(widgetId:string)=>void;
  };
 }
}

type CustomerProfile={full_name:string;phone:string;email:string;city:string;address:string};
type OrderItem={product?:{id?:string;name?:string;price?:number;image_url?:string};quantity?:number};
type CustomerOrder={id:string;order_number:string;status:string;payment_status:string;payment_method:string;total_amount:number;currency:string;items:OrderItem[];shipping_address:Record<string,string>;created_at:string;expected_delivery_date:string|null};
type LookupPayload={profile:CustomerProfile|null;orders:CustomerOrder[];phone:string};

const turnstileSiteKey=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY||"";
const formatINR=(value:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(Number(value||0));
const digitsOnly=(value:string)=>value.replace(/[^0-9]/g,"");
function normalizePhone(value:string){
 const digits=digitsOnly(value);
 if(digits.length===10)return "+91"+digits;
 if(digits.length===12&&digits.startsWith("91"))return "+"+digits;
 if(value.trim().startsWith("+")&&digits.length>=11&&digits.length<=15)return "+"+digits;
 throw new Error("Enter a valid mobile number with country code, or a 10-digit Indian mobile number.");
}

export default function AccountPage(){
 const clientRef=useRef<ReturnType<typeof createClient>|null>(null);
 const captchaRef=useRef<HTMLDivElement|null>(null);
 const widgetIdRef=useRef<string|null>(null);
 const [step,setStep]=useState<"phone"|"otp"|"history">("phone");
 const [phone,setPhone]=useState("");
 const [phoneE164,setPhoneE164]=useState("");
 const [otp,setOtp]=useState("");
 const [captchaToken,setCaptchaToken]=useState("");
 const [profile,setProfile]=useState<CustomerProfile|null>(null);
 const [orders,setOrders]=useState<CustomerOrder[]>([]);
 const [verifiedPhone,setVerifiedPhone]=useState("");
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const [loadingHistory,setLoadingHistory]=useState(false);

 const loadCustomerHistory=useCallback(async(accessToken:string)=>{
  setLoadingHistory(true);setError("");
  try{
   const response=await fetch("/api/customer/orders",{headers:{Authorization:"Bearer "+accessToken},cache:"no-store"});
   const payload=await response.json();
   if(!response.ok)throw new Error(payload.error||"Could not load your order history.");
   const result=payload as LookupPayload;
   setProfile(result.profile);
   setOrders(Array.isArray(result.orders)?result.orders:[]);
   setVerifiedPhone(result.phone||"");
   setStep("history");
  }catch(err:any){setError(err?.message||"Could not load your account details.");}
  finally{setLoadingHistory(false);}
 },[]);

 useEffect(()=>{
  try{
   const client=createClient();
   clientRef.current=client;
   client.auth.getSession().then(({data,error})=>{
    if(error){setError(error.message);return;}
    const session=data.session;
    if(session?.user?.phone){
     setPhone(session.user.phone);
     setPhoneE164(session.user.phone);
     loadCustomerHistory(session.access_token);
    }
   });
  }catch(err:any){setError(err?.message||"Supabase is not configured.");}
 },[loadCustomerHistory]);

 useEffect(()=>{
  if(!turnstileSiteKey||step!=="phone")return;
  let script:HTMLScriptElement|null=null;
  let onLoad:(()=>void)|null=null;
  const renderWidget=()=>{
   if(!window.turnstile||!captchaRef.current||widgetIdRef.current)return;
   widgetIdRef.current=window.turnstile.render(captchaRef.current,{
    sitekey:turnstileSiteKey,
    theme:"light",
    callback:(token:string)=>{setCaptchaToken(token);setError("");},
    "expired-callback":()=>setCaptchaToken(""),
    "error-callback":()=>{setCaptchaToken("");setError("CAPTCHA could not be verified. Please refresh the challenge.");}
   });
  };
  if(window.turnstile){renderWidget();}
  else{
   script=document.getElementById("nirav-turnstile-script") as HTMLScriptElement|null;
   if(script){onLoad=renderWidget;script.addEventListener("load",onLoad);}
   else{
    script=document.createElement("script");
    script.id="nirav-turnstile-script";
    script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async=true;
    script.defer=true;
    script.onload=renderWidget;
    document.head.appendChild(script);
   }
  }
  return()=>{
   if(script&&onLoad)script.removeEventListener("load",onLoad);
   if(widgetIdRef.current&&window.turnstile){
    window.turnstile.remove(widgetIdRef.current);
    widgetIdRef.current=null;
   }
  };
 },[step]);

 async function sendCode(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setError("");setMessage("");
  if(!turnstileSiteKey){setError("CAPTCHA is not configured yet. Add the Cloudflare Turnstile site key to Vercel first.");setBusy(false);return;}
  if(!captchaToken){setError("Please complete the CAPTCHA before requesting your verification code.");setBusy(false);return;}
  try{
   const normalized=normalizePhone(phone);
   const client=clientRef.current||createClient();
   clientRef.current=client;
   const {error}=await client.auth.signInWithOtp({phone:normalized,options:{captchaToken}});
   if(error)throw error;
   setPhoneE164(normalized);
   setOtp("");
   setStep("otp");
   setMessage("A 6-digit verification code has been sent to "+normalized+".");
   setCaptchaToken("");
  }catch(err:any){setError(err?.message||"Could not send the verification code. Check the number and try again.");}
  finally{setBusy(false);}
 }

 async function verifyCode(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setError("");setMessage("");
  if(!/^\d{6}$/.test(otp.trim())){setError("Enter the 6-digit code sent to your phone.");setBusy(false);return;}
  try{
   const client=clientRef.current||createClient();
   clientRef.current=client;
   const {data,error}=await client.auth.verifyOtp({phone:phoneE164,token:otp.trim(),type:"sms"});
   if(error)throw error;
   if(!data.session)throw new Error("Phone verification did not create a secure session. Please try again.");
   await loadCustomerHistory(data.session.access_token);
  }catch(err:any){setError(err?.message||"The verification code is incorrect or has expired.");}
  finally{setBusy(false);}
 }

 async function resendCode(){
  setStep("phone");setMessage("Complete the CAPTCHA again, then request a new code.");
  setError("");setCaptchaToken("");setOtp("");
  try{const client=clientRef.current||createClient();if(widgetIdRef.current&&window.turnstile)window.turnstile.reset(widgetIdRef.current);}catch{}
 }

 async function signOut(){
  setBusy(true);setError("");
  try{
   const client=clientRef.current||createClient();
   const {error}=await client.auth.signOut();
   if(error)throw error;
   setStep("phone");setPhone("");setPhoneE164("");setOtp("");setCaptchaToken("");
   setProfile(null);setOrders([]);setVerifiedPhone("");setMessage("You have signed out.");
  }catch(err:any){setError(err?.message||"Could not sign out.");}
  finally{setBusy(false);}
 }

 return <main className="account-page">
  <Link href="/" className="account-logo">NIRAV<small>Wear your worth</small></Link>
  <section className={step==="history"?"account-history-panel":""}>
   <p className="eyebrow">WELCOME TO NIRAV</p>
   {step==="phone"&&<>
    <h1>Find your orders</h1>
    <p>Use the mobile number you entered at checkout. We’ll verify that you own the number before showing your saved customer details and past orders.</p>
    <form onSubmit={sendCode}>
     <label>Mobile number<input value={phone} onChange={e=>setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="10-digit mobile number" required/></label>
     {turnstileSiteKey?<div className="account-captcha-wrap"><span>Security check</span><div ref={captchaRef}/></div>:<div className="account-setup-notice">CAPTCHA setup required: add <b>NEXT_PUBLIC_TURNSTILE_SITE_KEY</b> in Vercel and configure the Turnstile secret in Supabase Auth.</div>}
     {error&&<div className="admin-error">{error}</div>}
     {message&&<div className="admin-saved">{message}</div>}
     <button className="button button-dark" disabled={busy||!turnstileSiteKey||!captchaToken}>{busy?"Sending code…":"Send verification code"}</button>
    </form>
    <p className="account-security-note">Your phone number is used to find the customer record. CAPTCHA helps block automated requests; the SMS code verifies phone ownership.</p>
   </>}
   {step==="otp"&&<>
    <h1>Verify your number</h1>
    <p>Enter the 6-digit code sent to <b>{phoneE164}</b>.</p>
    <form onSubmit={verifyCode}>
     <label>Verification code<input value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,6))} inputMode="numeric" autoComplete="one-time-code" placeholder="000000" maxLength={6} required/></label>
     {error&&<div className="admin-error">{error}</div>}
     {message&&<div className="admin-saved">{message}</div>}
     <button className="button button-dark" disabled={busy||otp.length!==6}>{busy?"Verifying…":"Verify & view orders"}</button>
    </form>
    <button className="account-switch" onClick={resendCode}>Use another number / resend code</button>
   </>}
   {step==="history"&&<>
    <div className="account-history-heading"><div><h1>Your NIRAV account</h1><p>Verified phone: <b>{verifiedPhone}</b></p></div><button className="account-signout" onClick={signOut} disabled={busy}>Sign out</button></div>
    {loadingHistory?<p>Loading your saved customer details…</p>:<>
     <div className="account-customer-card">
      <div className="account-customer-avatar">{(profile?.full_name||"N").trim().charAt(0).toUpperCase()}</div>
      <div><strong>{profile?.full_name||"NIRAV customer"}</strong><span>{profile?.phone||verifiedPhone}</span>{profile?.email&&<span>{profile.email}</span>}{profile?.city&&<span>{profile.city}</span>}{profile?.address&&<span>{profile.address}</span>}</div>
     </div>
     <div className="account-orders-heading"><h2>Order history</h2><span>{orders.length} order{orders.length===1?"":"s"}</span></div>
     {orders.length? <div className="account-orders-list">{orders.map(order=><article className="account-order-card" key={order.id}>
      <div className="account-order-top"><div><small>ORDER NUMBER</small><strong>{order.order_number}</strong><span>{new Date(order.created_at).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})}</span></div><strong className="account-order-total">{formatINR(order.total_amount)}</strong></div>
      <div className="account-order-statuses"><span>Order: <b>{String(order.status||"pending").replace(/_/g," ")}</b></span><span>Payment: <b>{String(order.payment_status||"pending").replace(/_/g," ")}</b></span></div>
      <div className="account-order-items">{(order.items||[]).map((item,index)=><div key={item.product?.id||index}><span>{item.product?.name||"Jewellery item"} × {Number(item.quantity||1)}</span><b>{formatINR(Number(item.product?.price||0)*Number(item.quantity||1))}</b></div>)}</div>
      {order.shipping_address&&<p className="account-order-address"><b>Delivery address:</b> {[order.shipping_address.address,order.shipping_address.city,order.shipping_address.postal_code,order.shipping_address.pincode].filter(Boolean).join(", ")||"Address saved with order"}</p>}
      {order.expected_delivery_date&&<p className="account-order-address"><b>Expected delivery:</b> {new Date(order.expected_delivery_date).toLocaleDateString("en-IN")}</p>}
     </article>)}</div>:<div className="account-no-orders"><h3>No previous orders found</h3><p>Orders placed with this verified mobile number will appear here after checkout.</p><Link href="/products" className="button button-dark">Explore jewellery</Link></div>}
    </>}
    {error&&<div className="admin-error">{error}</div>}
   </>}
  </section>
  <Link href="/" className="back-link">← Continue shopping</Link>
 </main>;
}
