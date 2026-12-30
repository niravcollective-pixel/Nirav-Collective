import {createHmac} from "crypto";
import {NextRequest,NextResponse} from "next/server";

export const runtime="nodejs";
export const dynamic="force-dynamic";

const supabaseUrl=(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||"").replace(/\/$/,"");
const supabaseSecret=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY||"";
const turnstileSecret=process.env.TURNSTILE_SECRET_KEY||"";
const hashSecret=process.env.LOOKUP_HASH_SECRET||supabaseSecret;

function json(data:unknown,status=200){
 return NextResponse.json(data,{status,headers:{"Cache-Control":"no-store, private","Vary":"Origin"}});
}
function hash(value:string){
 return createHmac("sha256",hashSecret).update(value).digest("hex");
}
function phoneVariants(phone:string){
 const digits=phone.replace(/\D/g,"");
 if(digits.length!==10)throw new Error("Enter a valid 10-digit Indian mobile number.");
 return {digits,variants:[digits,"91"+digits]};
}
function supabaseHeaders(extra:Record<string,string>={}){
 return {apikey:supabaseSecret,Authorization:"Bearer "+supabaseSecret,"Content-Type":"application/json",...extra};
}
async function database(path:string,init:RequestInit={}){
 const response=await fetch(supabaseUrl+path,{...init,headers:supabaseHeaders((init.headers||{}) as Record<string,string>),cache:"no-store"});
 const data=await response.json().catch(()=>null);
 if(!response.ok)throw new Error(data?.message||"Could not retrieve order information.");
 return data;
}
async function verifyCaptcha(token:string,ip:string){
 const body=new URLSearchParams({secret:turnstileSecret,response:token});
 if(ip&&ip!=="unknown")body.set("remoteip",ip);
 const response=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{
  method:"POST",
  headers:{"Content-Type":"application/x-www-form-urlencoded"},
  body,
  cache:"no-store"
 });
 const result=await response.json().catch(()=>null);
 const allowedHosts=["niravcollective.in","www.niravcollective.in","nirav-collective.vercel.app"];
 return Boolean(result?.success&&allowedHosts.includes(String(result.hostname||"").toLowerCase()));
}
async function countAttempts(column:"phone_hash"|"ip_hash",value:string,since:string){
 const params=new URLSearchParams({
  select:"id",
  [column]:"eq."+value,
  created_at:"gte."+since,
  limit:"21"
 });
 const rows=await database("/rest/v1/customer_order_lookup_attempts?"+params.toString());
 return Array.isArray(rows)?rows.length:0;
}

export async function POST(request:NextRequest){
 if(!supabaseUrl||!supabaseSecret||!turnstileSecret||!hashSecret){
  return json({error:"Order lookup is not fully configured yet. The store administrator must add the Supabase server key and Cloudflare Turnstile secret in Vercel."},503);
 }
 let body:any;
 try{body=await request.json();}catch{return json({error:"Invalid request."},400);}
 const phone=String(body?.phone||"");
 const captchaToken=String(body?.captchaToken||"");
 if(!captchaToken)return json({error:"Complete the CAPTCHA security check."},400);

 let parsed:{digits:string;variants:string[]};
 try{parsed=phoneVariants(phone);}catch(error:any){return json({error:error.message},400);}

 const ip=request.headers.get("x-real-ip")||request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";
 const phoneHash=hash(parsed.digits);
 const ipHash=hash(ip);

 try{
  const captchaOk=await verifyCaptcha(captchaToken,ip);
  if(!captchaOk)return json({error:"CAPTCHA verification failed or expired. Please complete the security check again."},400);

  const now=Date.now();
  const [phoneAttempts,ipAttempts]=await Promise.all([
   countAttempts("phone_hash",phoneHash,new Date(now-60*60*1000).toISOString()),
   countAttempts("ip_hash",ipHash,new Date(now-15*60*1000).toISOString())
  ]);
  if(phoneAttempts>=5)return json({error:"Too many lookups for this mobile number. Please try again in an hour."},429);
  if(ipAttempts>=20)return json({error:"Too many lookup requests from this connection. Please try again later."},429);

  await database("/rest/v1/customer_order_lookup_attempts",{method:"POST",headers:{"Prefer":"return=minimal"},body:JSON.stringify({phone_hash:phoneHash,ip_hash:ipHash})});

  const contactsParams=new URLSearchParams({
   select:"id",
   phone_normalized:"in.("+parsed.variants.join(",")+")",
   limit:"10"
  });
  const contacts=await database("/rest/v1/customer_contacts?"+contactsParams.toString());
  const contactIds=Array.isArray(contacts)?Array.from(new Set(contacts.map((item:any)=>String(item.id)).filter(Boolean))):[];

  let orderRows:any[]=[];
  if(contactIds.length){
   const orderParams=new URLSearchParams({
    select:"id,order_number,status,created_at",
    customer_id:"in.("+contactIds.join(",")+")",
    order:"created_at.desc",
    limit:"5"
   });
   const rows=await database("/rest/v1/orders?"+orderParams.toString());
   orderRows=Array.isArray(rows)?rows:[];
  }

  // Only reveal a masked reference, creation date and high-level order status.
  // Never return customer name, address, items, amount, or payment details from a phone-only lookup.
  const orders=orderRows.map((row:any)=>({
   id:String(row.id),
   reference:"••••"+String(row.order_number||"").slice(-4).toUpperCase(),
   status:String(row.status||"pending"),
   created_at:row.created_at
  }));
  return json({maskedPhone:"••••••"+parsed.digits.slice(-4),orders});
 }catch(error:any){
  return json({error:error?.message||"We could not complete the order lookup. Please try again."},500);
 }
}
