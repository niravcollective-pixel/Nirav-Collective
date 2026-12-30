import {createHmac,timingSafeEqual} from "crypto";

export const runtime="nodejs";
export const dynamic="force-dynamic";

const supabaseUrl=(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||"").replace(/\/$/,"");
const supabaseKey=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY||"";
const webhookSecret=process.env.RAZORPAY_WEBHOOK_SECRET||"";

function json(data:unknown,status=200){
 return Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
}

function validSignature(rawBody:string,received:string){
 if(!webhookSecret||!received)return false;
 const expected=createHmac("sha256",webhookSecret).update(rawBody,"utf8").digest("hex");
 const expectedBuffer=Buffer.from(expected,"hex");
 const receivedBuffer=Buffer.from(received,"hex");
 return expectedBuffer.length===receivedBuffer.length&&timingSafeEqual(expectedBuffer,receivedBuffer);
}

async function supabaseRequest(path:string,init:RequestInit={}){
 const response=await fetch(supabaseUrl+path,{
  ...init,
  headers:{
   apikey:supabaseKey,
   Authorization:"Bearer "+supabaseKey,
   "Content-Type":"application/json",
   ...(init.headers||{})
  },
  cache:"no-store"
 });
 const result=await response.json().catch(()=>null);
 if(!response.ok)throw new Error(result?.message||result?.hint||"Could not update the NIRAV order.");
 return result;
}

export async function POST(request:Request){
 if(!supabaseUrl||!supabaseKey||!webhookSecret){
  return json({error:"Razorpay webhook is not configured."},503);
 }

 // Razorpay signs the exact raw request body. Do not parse it before checking.
 const rawBody=await request.text();
 const signature=request.headers.get("x-razorpay-signature")||"";
 if(!validSignature(rawBody,signature)){
  return json({error:"Invalid Razorpay webhook signature."},401);
 }

 let event:any;
 try{event=JSON.parse(rawBody);}catch{return json({error:"Invalid webhook payload."},400);}

 const eventType=String(event?.event||"");
 if(eventType!=="payment.captured"&&eventType!=="order.paid"){
  // Acknowledge unrelated subscribed events without modifying an order.
  return json({received:true,ignored:true});
 }

 const payment=event?.payload?.payment?.entity;
 const gatewayOrder=event?.payload?.order?.entity;
 const paymentId=String(payment?.id||"");
 const gatewayOrderId=String(payment?.order_id||gatewayOrder?.id||"");
 const captured=payment?.status==="captured"||eventType==="order.paid";
 if(!paymentId||!gatewayOrderId||!captured){
  return json({error:"Captured payment details are missing from the webhook."},400);
 }

 try{
  const query=new URLSearchParams({
   razorpay_order_id:"eq."+gatewayOrderId,
   select:"id,order_number,total_amount,currency,payment_status,razorpay_order_id",
   limit:"1"
  });
  const orders=await supabaseRequest("/rest/v1/orders?"+query.toString());
  const order=Array.isArray(orders)?orders[0]:null;
  if(!order)return json({error:"No NIRAV order matches this Razorpay order."},404);

  const paidAmount=Number(payment?.amount??gatewayOrder?.amount_paid);
  const expectedAmount=Math.round(Number(order.total_amount)*100);
  const currency=String(payment?.currency||gatewayOrder?.currency||order.currency||"INR");
  if(!Number.isSafeInteger(paidAmount)||paidAmount!==expectedAmount||currency!=="INR"){
   return json({error:"Webhook payment amount or currency does not match the NIRAV order."},400);
  }

  // This RPC is idempotent: it locks the order and decrements inventory only once.
  const result=await supabaseRequest("/rest/v1/rpc/complete_nirav_paid_order",{
   method:"POST",
   body:JSON.stringify({p_order_id:order.id,p_payment_id:paymentId})
  });
  const completion=Array.isArray(result)?result[0]:result;
  return json({
   received:true,
   order_number:order.order_number,
   payment_status:"paid",
   inventory_issue:Boolean(completion?.inventory_issue)
  });
 }catch(error:any){
  return json({error:error?.message||"Could not process Razorpay webhook."},500);
 }
}
