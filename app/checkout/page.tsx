"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
import {formatINR} from "@/lib/store";

type Item={product:{id:string;name:string;price:number;image_url:string};quantity:number};
type CreatedOrder={order_id:string;order_number:string;total_amount:number};
type GatewayOrder=CreatedOrder&{razorpay_order_id:string;amount:number;key_id:string};

declare global {
 interface Window {
  Razorpay?: new (options:any)=>{open:()=>void;on:(event:string,callback:(response:any)=>void)=>void};
 }
}

export default function CheckoutPage(){
 const [items,setItems]=useState<Item[]>([]);
 const [name,setName]=useState("");
 const [phone,setPhone]=useState("");
 const [email,setEmail]=useState("");
 const [address,setAddress]=useState("");
 const [city,setCity]=useState("");
 const [step,setStep]=useState<"details"|"payment"|"success">("details");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [createdOrder,setCreatedOrder]=useState<CreatedOrder|null>(null);
 const [pendingOrder,setPendingOrder]=useState<CreatedOrder|null>(null);
 const [gatewayConfigured,setGatewayConfigured]=useState(false);
 const [gatewayScriptReady,setGatewayScriptReady]=useState(false);
 const [gatewayStatus,setGatewayStatus]=useState("Checking secure payment availability…");

 useEffect(()=>{try{setItems(JSON.parse(localStorage.getItem("nirav-cart")||"[]"))}catch{setItems([])};let active=true;const supabase=createClient();supabase.auth.getUser().then(async({data})=>{if(!active||!data.user)return;const {data:profile}=await supabase.from("customer_profiles").select("full_name,phone,address,pincode").eq("user_id",data.user.id).maybeSingle();if(!active||!profile)return;setName(profile.full_name||"");setPhone(profile.phone||data.user.phone||"");setAddress(profile.address||"");setCity(profile.pincode||"");}).catch(()=>{});return()=>{active=false}},[]);
 useEffect(()=>{
  let active=true;
  fetch("/api/razorpay",{cache:"no-store"})
   .then(async response=>{const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not check payment setup.");return data})
   .then(data=>{if(!active)return;setGatewayConfigured(Boolean(data.configured));setGatewayStatus(data.configured?"Secure Razorpay checkout is ready.":"Razorpay account setup is pending. Online payment will be enabled after the gateway keys are added.");})
   .catch(()=>{if(active){setGatewayConfigured(false);setGatewayStatus("Payment gateway availability could not be checked. Please try again later.");}});
  return()=>{active=false};
 },[]);
 useEffect(()=>{
  if(!gatewayConfigured)return;
  if(window.Razorpay){setGatewayScriptReady(true);return;}
  const script=document.createElement("script");
  script.src="https://checkout.razorpay.com/v1/checkout.js";
  script.async=true;
  script.onload=()=>setGatewayScriptReady(true);
  script.onerror=()=>setGatewayStatus("Secure checkout could not load. Please refresh and try again.");
  document.body.appendChild(script);
  return()=>{script.onload=null;script.onerror=null};
 },[gatewayConfigured]);

 const total=items.reduce((s,x)=>s+x.product.price*x.quantity,0);
 const continueToPayment=(e:React.FormEvent<HTMLFormElement>)=>{e.preventDefault();setError("");setStep("payment");window.scrollTo({top:0,behavior:"smooth"});};

 async function startPayment(){
  if(!items.length||busy)return;
  if(!gatewayConfigured||!gatewayScriptReady||!window.Razorpay){setError("Razorpay is not configured yet. Please try again after the store completes payment setup.");return;}
  setBusy(true);setError("");
  try{
   const client=createClient();
   const {data:sessionData}=await client.auth.getSession();
   const requestHeaders:Record<string,string>={"Content-Type":"application/json"};
   if(sessionData.session?.access_token)requestHeaders.Authorization="Bearer "+sessionData.session.access_token;
   const response=await fetch("/api/razorpay",{method:"POST",headers:requestHeaders,body:JSON.stringify({
    action:"create",
    existing_order_id:pendingOrder?.order_id||null,
    customer:{name,phone,email,address,city},
    items
   })});
   const payload=await response.json();
   if(!response.ok)throw new Error(payload.error||"Unable to start secure payment.");
   const gatewayOrder=payload as GatewayOrder;
   const orderSummary={order_id:gatewayOrder.order_id,order_number:gatewayOrder.order_number,total_amount:Number(gatewayOrder.total_amount)};
   setPendingOrder(orderSummary);
   const Razorpay=window.Razorpay;
   if(!Razorpay)throw new Error("Secure payment window is unavailable. Please refresh and try again.");
   const checkout=new Razorpay({
    key:gatewayOrder.key_id,
    amount:gatewayOrder.amount,
    currency:"INR",
    name:"NIRAV Collective",
    description:"Jewellery order "+gatewayOrder.order_number,
    order_id:gatewayOrder.razorpay_order_id,
    prefill:{name,contact:phone,email},
    notes:{order_number:gatewayOrder.order_number},
    theme:{color:"#4b2b1e"},
    handler:async(paymentResponse:any)=>{
     setBusy(true);setError("");
     try{
      const verifyResponse=await fetch("/api/razorpay",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
       action:"verify",
       order_id:gatewayOrder.order_id,
       razorpay_order_id:paymentResponse.razorpay_order_id,
       razorpay_payment_id:paymentResponse.razorpay_payment_id,
       razorpay_signature:paymentResponse.razorpay_signature
      })});
      const verified=await verifyResponse.json();
      if(!verifyResponse.ok)throw new Error(verified.error||"Payment verification failed. Your order has not been marked as paid.");
      setCreatedOrder({order_id:verified.order_id,order_number:verified.order_number,total_amount:Number(verified.total_amount)});
      localStorage.removeItem("nirav-cart");
      setItems([]);
      setStep("success");
      window.scrollTo({top:0,behavior:"smooth"});
     }catch(err:any){setError(err?.message||"We could not verify the payment. Please contact NIRAV with your payment reference.");}
     finally{setBusy(false);}
    },
    modal:{ondismiss:()=>setBusy(false)}
   });
   checkout.on("payment.failed",(failure:any)=>{setError(failure?.error?.description||"Payment was not completed. You can try again.");setBusy(false);});
   setBusy(false);
   checkout.open();
  }catch(err:any){setError(err?.message||"Unable to start payment. Please try again.");setBusy(false);}
 }

 return <main className="checkout-page">
  <header>
   <Link href="/" className="account-logo">NIRAV<small>Wear your worth</small></Link>
   {step==="payment"
    ?<button type="button" className="checkout-nav-action" onClick={()=>{setError("");setStep("details");window.scrollTo({top:0,behavior:"smooth"})}} disabled={busy}>← Back to details</button>
    :<Link href="/products" className="checkout-nav-action">← Continue shopping</Link>}
  </header>
  <div className="checkout-page-heading"><p className="eyebrow">NIRAV COLLECTIVE</p><h1>Secure checkout</h1><div className="checkout-stepper">
   <div className={step==="details"?"active":step==="payment"||step==="success"?"complete":""}><span>1</span><b>Details</b></div><i/><div className={step==="payment"?"active":step==="success"?"complete":""}><span>2</span><b>Payment</b></div><i/><div className={step==="success"?"active":""}><span>3</span><b>Confirmation</b></div>
  </div></div>
  {step==="success"&&createdOrder?<section className="checkout-success">
   <div className="checkout-success-mark">✓</div><p className="eyebrow">PAYMENT SUCCESSFUL</p><h2>Thank you, {name}.</h2>
   <p>Your payment has been received successfully. Your order is now waiting for confirmation from the NIRAV team.</p>
   <div className="checkout-success-order"><span>Order number</span><strong>{createdOrder.order_number}</strong><span>Amount paid</span><strong>{formatINR(Number(createdOrder.total_amount))}</strong><span>Payment status</span><strong className="paid">Paid</strong><span>Order status</span><strong className="pending">Pending admin confirmation</strong></div>
   <p className="checkout-success-small">You do not need to message us on WhatsApp. Our team will review your order and contact you manually.</p>
   <Link href="/products" className="button button-dark">Continue shopping</Link>
  </section>
  :!items.length?<section className="checkout-empty"><p>Your shopping bag is empty.</p><Link className="button button-dark" href="/products">Explore jewellery</Link></section>
  :<div className="checkout-layout">
   <section className="checkout-main-card">
    {step==="details"?<form onSubmit={continueToPayment}>
     <div className="checkout-section-heading"><span>STEP 01</span><h2>Delivery details</h2><p>Enter the details for your jewellery order.</p></div>
     <label>Full name<input required value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></label>
     <label>Mobile number<input required inputMode="tel" pattern="[0-9+ ]{10,15}" value={phone} onChange={e=>setPhone(e.target.value)} autoComplete="tel"/></label>
     <label>Email address (optional)<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label>
     <label>Delivery address<textarea required value={address} onChange={e=>setAddress(e.target.value)} autoComplete="street-address"/></label>
     <label>City / PIN code<input required value={city} onChange={e=>setCity(e.target.value)} autoComplete="postal-code"/></label>
     {error&&<div className="admin-error">{error}</div>}
     <p className="checkout-note">Your details will be securely saved with your order when you start payment. No WhatsApp message will be sent automatically.</p>
     <button className="button button-dark" type="submit">Continue to payment <span>→</span></button>
    </form>
    :<section className="checkout-payment-step">
     <div className="checkout-section-heading"><span>STEP 02</span><h2>Choose payment</h2><p>Review your order and pay securely online.</p></div>
     <div className="checkout-payment-option selected">
      <div className="checkout-payment-option-top"><span className="checkout-payment-radio">✓</span><div><b>Razorpay secure checkout</b><small>UPI · Credit / debit cards · Netbanking · Wallets</small></div><img className="razorpay-official-logo" src="/images/razorpay-logo.webp" alt="Razorpay" width="110" height="24"/></div>
      <div className="checkout-payment-divider"/>
      <div className="checkout-payment-trust"><span>⌑</span><div><b>Secure payment processing</b><small>Your payment details are handled by Razorpay. NIRAV does not store your card or UPI credentials.</small></div></div>
     </div>
     <div className={gatewayConfigured?"checkout-gateway-status ready":"checkout-gateway-status"}>
      <span className="checkout-gateway-status-dot"/><div><b>{gatewayConfigured?"Gateway connection available":"Payment gateway setup pending"}</b><small>{gatewayStatus}</small></div>
     </div>
     {error&&<div className="admin-error">{error}</div>}
     <div className="checkout-payment-actions">
      <button type="button" className="button button-dark checkout-pay-button" onClick={startPayment} disabled={busy||!gatewayConfigured||!gatewayScriptReady}>
       {busy?"Preparing secure payment…":gatewayConfigured&&gatewayScriptReady?"Pay securely "+formatINR(total):"Razorpay setup pending"}
      </button>
     </div>
     <p className="checkout-note">After successful payment, your order will be saved in the admin portal with Payment: Paid and Order: Pending. The NIRAV team will confirm it and contact you manually.</p>
    </section>}
   </section>
   <aside className="checkout-order-card"><div className="checkout-order-card-heading"><h2>Order summary</h2><span>{items.length} item{items.length===1?"":"s"}</span></div>
    {items.map(x=><div className="checkout-line" key={x.product.id}><span>{x.product.name} × {x.quantity}</span><b>{formatINR(x.product.price*x.quantity)}</b></div>)}
    <div className="checkout-total"><b>Total payable</b><strong>{formatINR(total)}</strong></div>
    <div className="checkout-order-secure"><span className="checkout-order-secure-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3.2 19 6v5.2c0 4.6-2.9 7.7-7 9.6-4.1-1.9-7-5-7-9.6V6l7-2.8Z" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round"/><path d="m9 12.1 2 2 4-4.2" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"/></svg></span><p><b>Safe & secure payment</b><small>Payments are completed through Razorpay. Your card and UPI details are not stored by NIRAV.</small></p></div>
    <div className="checkout-payment-methods-artwork"><img src="/images/upi-payment-methods.webp" alt="UPI, Paytm, Google Pay and PhonePe payment app logos" width="300" height="154"/><p>Payment options are displayed by Razorpay at checkout and may vary by device or bank.</p></div>
   </aside>
  </div>}
 </main>;
}
