"use client";

import {useEffect,useRef,useState} from "react";
import Link from "next/link";

declare global {
 interface Window {
  turnstile?: {
   render:(container:HTMLElement,options:Record<string,unknown>)=>string;
   reset:(widgetId?:string)=>void;
   remove:(widgetId:string)=>void;
  };
 }
}

type OrderSummary={
 id:string;
 reference:string;
 status:string;
 created_at:string;
};
type LookupResult={
 maskedPhone:string;
 orders:OrderSummary[];
};

const siteKey=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY||"";

function normalizeIndianPhone(value:string){
 const digits=value.replace(/\D/g,"");
 if(digits.length===10)return digits;
 if(digits.length===12&&digits.startsWith("91"))return digits.slice(2);
 if(value.trim().startsWith("+91")&&digits.length===12)return digits.slice(2);
 throw new Error("Enter a valid 10-digit Indian mobile number.");
}

function readableStatus(value:string){
 return String(value||"pending").replace(/[_-]/g," ").replace(/\b\w/g,(char)=>char.toUpperCase());
}

export default function AccountPage(){
 const captchaRef=useRef<HTMLDivElement|null>(null);
 const widgetIdRef=useRef<string|null>(null);
 const [phone,setPhone]=useState("");
 const [captchaToken,setCaptchaToken]=useState("");
 const [orders,setOrders]=useState<OrderSummary[]>([]);
 const [maskedPhone,setMaskedPhone]=useState("");
 const [submitted,setSubmitted]=useState(false);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);

 useEffect(()=>{
  if(!siteKey)return;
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
    "error-callback":()=>{setCaptchaToken("");setError("The security check could not load. Please refresh and try again.");}
   });
  };

  if(window.turnstile)renderWidget();
  else{
   const existing=document.getElementById("nirav-turnstile-script") as HTMLScriptElement|null;
   if(existing){
    script=existing;
    onLoad=renderWidget;
    existing.addEventListener("load",onLoad);
   }else{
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
 },[]);

 async function lookupOrders(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();
  setError("");
  setBusy(true);
  setSubmitted(false);
  setOrders([]);

  if(!siteKey){setError("The CAPTCHA widget has not been configured yet.");setBusy(false);return;}
  if(!captchaToken){setError("Please complete the CAPTCHA security check.");setBusy(false);return;}

  try{
   const normalizedPhone=normalizeIndianPhone(phone);
   const response=await fetch("/api/customer/orders",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({phone:normalizedPhone,captchaToken}),
    cache:"no-store"
   });
   const payload=await response.json();
   if(!response.ok)throw new Error(payload.error||"We could not look up orders for this number.");
   setOrders(Array.isArray(payload.orders)?payload.orders:[]);
   setMaskedPhone(String(payload.maskedPhone||""));
   setSubmitted(true);
  }catch(err:any){
   setError(err?.message||"Something went wrong. Please try again.");
  }finally{
   setBusy(false);
   setCaptchaToken("");
   if(widgetIdRef.current&&window.turnstile)window.turnstile.reset(widgetIdRef.current);
  }
 }

 function resetLookup(){
  setPhone("");
  setOrders([]);
  setMaskedPhone("");
  setSubmitted(false);
  setError("");
  setCaptchaToken("");
  if(widgetIdRef.current&&window.turnstile)window.turnstile.reset(widgetIdRef.current);
 }

 return <main className="account-page account-lookup-page">
  <header className="account-lookup-header">
   <Link href="/" className="account-logo">NIRAV<small>Wear your worth</small></Link>
   <Link href="/products" className="account-continue-link">Explore collections <span>↗</span></Link>
  </header>

  <div className="account-lookup-layout">
   <aside className="account-lookup-intro">
    <span className="account-lookup-kicker">NIRAV CUSTOMER CARE</span>
    <h1>Your orders.<br/>One simple place.</h1>
    <p>Check recent order progress using the mobile number you shared at checkout. No account creation or password is required.</p>
    <div className="account-lookup-points">
     <div><span>01</span><p><b>Enter your mobile number</b><small>Use the same number entered during checkout.</small></p></div>
     <div><span>02</span><p><b>Complete the security check</b><small>CAPTCHA helps prevent automated lookups.</small></p></div>
     <div><span>03</span><p><b>View recent order activity</b><small>See masked order references and their current status.</small></p></div>
    </div>
    <div className="account-lookup-footnote"><span>✧</span> Crafted with care. Delivered with trust.</div>
   </aside>

   <section className="account-lookup-card">
    {!submitted?<>
     <div className="account-lookup-card-icon">♢</div>
     <p className="eyebrow">ORDER LOOKUP</p>
     <h2>Find your order</h2>
     <p className="account-lookup-card-copy">Enter your registered mobile number to check recent order updates.</p>
     <form onSubmit={lookupOrders}>
      <label className="account-phone-label">Mobile number
       <div className="account-phone-input"><span>+91</span><input type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="Enter 10-digit number" value={phone} onChange={e=>setPhone(e.target.value.replace(/[^\d ]/g,"").slice(0,12))} maxLength={12} required/></div>
      </label>
      <div className="account-captcha-area">
       <span className="account-form-label">Security verification</span>
       {siteKey?<div ref={captchaRef} className="account-turnstile"/>:<div className="account-config-message">CAPTCHA setup is required before order lookup can be enabled.</div>}
      </div>
      {error&&<div className="account-lookup-error" role="alert">{error}</div>}
      <button className="account-lookup-submit" type="submit" disabled={busy||!siteKey||!captchaToken}>{busy?<><span className="account-button-spinner"/> Checking orders…</>:"Continue securely"}</button>
     </form>
     <p className="account-lookup-privacy"><span>♧</span> For privacy, this phone-only lookup shows limited order information. It never displays customer names, addresses, product details or payment information.</p>
    </>:<>
     <div className="account-lookup-success-icon">✓</div>
     <p className="eyebrow">LOOKUP COMPLETE</p>
     <h2>Recent order activity</h2>
     <p className="account-lookup-card-copy">Showing available updates for mobile number <b>{maskedPhone}</b>.</p>
     {orders.length?<div className="account-lookup-results">
      {orders.map(order=><article className="account-lookup-order" key={order.id}>
       <div><small>ORDER REFERENCE</small><strong>{order.reference}</strong><span>{new Date(order.created_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span></div>
       <span className={"account-lookup-status status-"+String(order.status||"pending").toLowerCase().replace(/[^a-z0-9]+/g,"-")}>{readableStatus(order.status)}</span>
      </article>)}
     </div>:<div className="account-lookup-empty"><span>◇</span><b>No recent orders found</b><p>Check that you entered the same mobile number used at checkout. Very recent orders may take a short time to appear.</p></div>}
     <p className="account-lookup-privacy"><span>♧</span> This is a limited order-status view. Contact NIRAV customer care for delivery-address or other personal order details.</p>
     <button className="account-lookup-secondary" type="button" onClick={resetLookup}>Check another number</button>
    </>}
   </section>
  </div>

  <footer className="account-lookup-footer"><Link href="/">← Back to NIRAV</Link><span>© NIRAV · Wear your worth</span><Link href="/contact">Need help?</Link></footer>
 </main>;
}
