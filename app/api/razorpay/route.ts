import {createHmac,timingSafeEqual} from "crypto";

export const runtime="nodejs";
export const dynamic="force-dynamic";

const supabaseUrl=(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||"").replace(/\/$/,"");
const supabaseKey=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY||"";
const supabasePublicKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||"";
const razorpayKeyId=process.env.RAZORPAY_KEY_ID||"";
const razorpayKeySecret=process.env.RAZORPAY_KEY_SECRET||"";

function json(data:unknown,status=200){return Response.json(data,{status,headers:{"Cache-Control":"no-store"}});}
function configured(){return Boolean(supabaseUrl&&supabaseKey&&razorpayKeyId&&razorpayKeySecret);}
function supabaseHeaders(extra:Record<string,string>={}){return {"apikey":supabaseKey,"Authorization":"Bearer "+supabaseKey,"Content-Type":"application/json",...extra};}
async function supabaseRequest(path:string,init:RequestInit={}){
 const response=await fetch(supabaseUrl+path,{...init,headers:supabaseHeaders((init.headers||{}) as Record<string,string>),cache:"no-store"});
 const body=await response.json().catch(()=>null);
 if(!response.ok)throw new Error(body?.message||body?.hint||"Could not save the order securely.");
 return body;
}
function razorpayAuth(){return "Basic "+Buffer.from(razorpayKeyId+":"+razorpayKeySecret).toString("base64");}
async function createRazorpayOrder(amount:number,receipt:string,orderId:string){
 const response=await fetch("https://api.razorpay.com/v1/orders",{method:"POST",headers:{"Authorization":razorpayAuth(),"Content-Type":"application/json"},body:JSON.stringify({amount,currency:"INR",receipt,notes:{nirav_order_id:orderId,order_number:receipt}}),cache:"no-store"});
 const data=await response.json().catch(()=>null);
 if(!response.ok)throw new Error(data?.error?.description||"Razorpay could not create the payment order.");
 return data;
}
async function readOrder(orderId:string,razorpayOrderId?:string){
 const filters=new URLSearchParams({id:"eq."+orderId,select:"id,order_number,total_amount,status,payment_status,razorpay_order_id,user_id",limit:"1"});
 if(razorpayOrderId)filters.set("razorpay_order_id","eq."+razorpayOrderId);
 const rows=await supabaseRequest("/rest/v1/orders?"+filters.toString());
 return Array.isArray(rows)?rows[0]:null;
}
async function resolveCustomerUserId(request:Request):Promise<string|null>{
 const authorization=request.headers.get("authorization")||"";
 const token=authorization.match(/^Bearer\\s+(.+)$/i)?.[1];
 if(!token)return null;
 if(!supabasePublicKey)throw new Error("Supabase publishable key is missing; please sign in again.");
 const response=await fetch(supabaseUrl+"/auth/v1/user",{
  headers:{apikey:supabasePublicKey,Authorization:"Bearer "+token},
  cache:"no-store"
 });
 const user=await response.json().catch(()=>null);
 if(!response.ok||!user?.id)throw new Error("Your NIRAV sign-in session has expired. Sign in again before placing your order.");
 return String(user.id);
}
async function updateOrder(orderId:string,values:Record<string,unknown>){
 await supabaseRequest("/rest/v1/orders?id=eq."+encodeURIComponent(orderId),{method:"PATCH",headers:{"Prefer":"return=minimal"},body:JSON.stringify({...values,updated_at:new Date().toISOString()})});
}
export async function GET(){
 return json({configured:configured()});
}
export async function POST(request:Request){
 if(!configured())return json({error:"Razorpay is not configured yet. Add the Razorpay Key ID, Key Secret and Supabase server key in Vercel after account setup."},503);
 let body:any;
 try{body=await request.json()}catch{return json({error:"Invalid request body."},400);}
 try{
  if(body?.action==="create"){
   let authenticatedUserId:string|null=null;
   try{authenticatedUserId=await resolveCustomerUserId(request);}catch(error:any){return json({error:error?.message||"Your customer session is invalid. Sign in again."},401);}
   let order:any;
   if(typeof body.existing_order_id==="string"&&body.existing_order_id){
    order=await readOrder(body.existing_order_id);
    if(!order||order.payment_status==="paid"||order.status==="cancelled")return json({error:"This order cannot be used for another payment. Refresh checkout and try again."},409);
    if(order.user_id&&order.user_id!==authenticatedUserId)return json({error:"This order belongs to another customer account."},403);
   }else{
    const customer=body.customer||{};
    const items=body.items;
    if(!String(customer.name||"").trim()||!String(customer.phone||"").trim()||!String(customer.address||"").trim()||!String(customer.city||"").trim()||!Array.isArray(items)||items.length===0||items.length>50)return json({error:"Complete your delivery details and check your shopping bag."},400);
    const result=await supabaseRequest("/rest/v1/rpc/create_nirav_guest_order",{method:"POST",body:JSON.stringify({
     p_customer_name:String(customer.name).trim(),
     p_customer_phone:String(customer.phone).trim(),
     p_customer_email:String(customer.email||"").trim(),
     p_city:String(customer.city).trim(),
     p_address:String(customer.address).trim(),
     p_items:items
    })});
    const created=Array.isArray(result)?result[0]:result;
    if(!created?.order_id||!created?.order_number||!Number.isFinite(Number(created.total_amount)))throw new Error("The store could not create your order.");
    order={id:created.order_id,order_number:created.order_number,total_amount:created.total_amount,payment_status:"pending",status:"pending"};
   }
   if(authenticatedUserId&&order.user_id!==authenticatedUserId)await updateOrder(order.id,{user_id:authenticatedUserId});
   const amount=Math.round(Number(order.total_amount)*100);
   if(!Number.isSafeInteger(amount)||amount<100)return json({error:"The order total must be at least ₹1.00."},400);
   const gatewayOrder=await createRazorpayOrder(amount,order.order_number,order.id);
   await updateOrder(order.id,{razorpay_order_id:gatewayOrder.id,razorpay_payment_id:"",payment_method:"razorpay"});
   return json({order_id:order.id,order_number:order.order_number,total_amount:Number(order.total_amount),razorpay_order_id:gatewayOrder.id,amount:gatewayOrder.amount,key_id:razorpayKeyId});
  }

  if(body?.action==="verify"){
   const orderId=String(body.order_id||"");
   const gatewayOrderId=String(body.razorpay_order_id||"");
   const paymentId=String(body.razorpay_payment_id||"");
   const signature=String(body.razorpay_signature||"");
   if(!orderId||!gatewayOrderId||!paymentId||!signature)return json({error:"Payment verification details are incomplete."},400);
   const order=await readOrder(orderId,gatewayOrderId);
   if(!order)return json({error:"This payment does not match the NIRAV order."},400);
   if(order.payment_status==="paid")return json({order_id:order.id,order_number:order.order_number,total_amount:Number(order.total_amount)});
   const expected=createHmac("sha256",razorpayKeySecret).update(gatewayOrderId+"|"+paymentId).digest("hex");
   const expectedBuffer=Buffer.from(expected,"hex");
   const receivedBuffer=Buffer.from(signature,"hex");
   if(expectedBuffer.length!==receivedBuffer.length||!timingSafeEqual(expectedBuffer,receivedBuffer))return json({error:"Payment signature could not be verified. The order has not been marked as paid."},400);
   const paymentResponse=await fetch("https://api.razorpay.com/v1/payments/"+encodeURIComponent(paymentId),{headers:{"Authorization":razorpayAuth()},cache:"no-store"});
   const payment=await paymentResponse.json().catch(()=>null);
   if(!paymentResponse.ok)return json({error:payment?.error?.description||"Unable to confirm the payment with Razorpay."},502);
   const expectedAmount=Math.round(Number(order.total_amount)*100);
   if(payment.order_id!==gatewayOrderId||Number(payment.amount)!==expectedAmount||payment.currency!=="INR")return json({error:"The payment amount or order reference does not match this order."},400);
   if(payment.status!=="captured")return json({error:"Razorpay has not captured this payment yet. Your order is still pending payment confirmation."},409);
   const completion=await supabaseRequest("/rest/v1/rpc/complete_nirav_paid_order",{method:"POST",body:JSON.stringify({p_order_id:order.id,p_payment_id:paymentId})});
   const finalResult=Array.isArray(completion)?completion[0]:completion;
   return json({order_id:order.id,order_number:order.order_number,total_amount:Number(order.total_amount),inventory_issue:Boolean(finalResult?.inventory_issue),inventory_message:String(finalResult?.inventory_message||"")});
  }
  return json({error:"Unsupported payment action."},400);
 }catch(error:any){
  return json({error:error?.message||"Payment request failed. Please try again."},500);
 }
}
