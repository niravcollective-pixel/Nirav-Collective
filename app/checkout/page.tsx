"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
import {formatINR} from "@/lib/store";

type Item={product:{id:string;name:string;price:number;image_url:string};quantity:number};
type CreatedOrder={order_id:string;order_number:string;total_amount:number};

export default function CheckoutPage(){
 const [items,setItems]=useState<Item[]>([]);
 const [name,setName]=useState("");
 const [phone,setPhone]=useState("");
 const [email,setEmail]=useState("");
 const [address,setAddress]=useState("");
 const [city,setCity]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [createdOrder,setCreatedOrder]=useState<CreatedOrder|null>(null);
 const [whatsappUrl,setWhatsappUrl]=useState("");
 useEffect(()=>{try{setItems(JSON.parse(localStorage.getItem("nirav-cart")||"[]"))}catch{}},[]);
 const total=items.reduce((s,x)=>s+x.product.price*x.quantity,0);
 async function order(e:any){
  e.preventDefault();if(!items.length||busy)return;
  setBusy(true);setError("");
  const popup=window.open("about:blank","_blank");
  try{
   const supabase=createClient();
   const {data,error:rpcError}=await supabase.rpc("create_nirav_guest_order",{
    p_customer_name:name,p_customer_phone:phone,p_customer_email:email,
    p_city:city,p_address:address,p_items:items
   });
   if(rpcError)throw rpcError;
   const result=(Array.isArray(data)?data[0]:data) as CreatedOrder;
   if(!result?.order_number)throw new Error("Your order could not be confirmed. Please try again.");
   const lines=items.map(x=>`${x.product.name} × ${x.quantity}`).join("\\n");
   const message=`Hello NIRAV, I have placed an order.\\n\\nOrder number: ${result.order_number}\\nName: ${name}\\nPhone: ${phone}\\nEmail: ${email||"Not provided"}\\nItems: ${lines}\\nTotal: ${formatINR(Number(result.total_amount))}\\nDelivery address: ${address}, ${city}\\n\\nPlease confirm my order and share payment details.`;
   const url=`https://wa.me/917975802514?text=${encodeURIComponent(message)}`;
   setCreatedOrder(result);setWhatsappUrl(url);
   localStorage.removeItem("nirav-cart");setItems([]);
   if(popup)popup.location.href=url;
  }catch(err:any){
   if(popup)popup.close();
   setError(err?.message||"Unable to place your order. Please try again.");
  }finally{setBusy(false);}
 }
 return <main className="checkout-page">
  <header><Link href="/" className="account-logo">NIRAV<small>Wear your worth</small></Link><Link href="/">Continue shopping</Link></header>
  <h1>Checkout</h1>
  {createdOrder?<section className="checkout-success"><div className="checkout-success-mark">✓</div><p className="eyebrow">ORDER CREATED</p><h2>Thank you, {name}.</h2><p>Your order has been saved. Your order number is <strong>{createdOrder.order_number}</strong>.</p><p>Continue to WhatsApp to send the order details to NIRAV for manual confirmation and payment instructions.</p><a className="button button-dark" href={whatsappUrl} target="_blank" rel="noreferrer">Continue to WhatsApp</a><Link href="/products" className="back-link">Continue shopping</Link></section>
  :!items.length?<section className="checkout-empty"><p>Your shopping bag is empty.</p><Link className="button button-dark" href="/products">Explore jewellery</Link></section>
  :<div className="checkout-layout">
   <form onSubmit={order}>
    <h2>Delivery details</h2>
    <label>Full name<input required value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></label>
    <label>Mobile number<input required inputMode="tel" pattern="[0-9+ ]{10,15}" value={phone} onChange={e=>setPhone(e.target.value)} autoComplete="tel"/></label>
    <label>Email address (optional)<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label>
    <label>Delivery address<textarea required value={address} onChange={e=>setAddress(e.target.value)} autoComplete="street-address"/></label>
    <label>City / PIN code<input required value={city} onChange={e=>setCity(e.target.value)} autoComplete="postal-code"/></label>
    {error&&<div className="admin-error">{error}</div>}
    <p className="checkout-note">Your order details will be saved securely with NIRAV and opened in WhatsApp for manual confirmation. Payment is not collected on this page.</p>
    <button className="button button-dark" disabled={busy}>{busy?"Creating order…":"Place order & continue to WhatsApp"}</button>
   </form>
   <aside><h2>Order summary</h2>{items.map(x=><div className="checkout-line" key={x.product.id}><span>{x.product.name} × {x.quantity}</span><b>{formatINR(x.product.price*x.quantity)}</b></div>)}<div className="checkout-total"><b>Total</b><strong>{formatINR(total)}</strong></div></aside>
  </div>}
 </main>;
}