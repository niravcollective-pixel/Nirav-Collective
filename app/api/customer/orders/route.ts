import {NextRequest,NextResponse} from "next/server";

export const runtime="nodejs";
export const dynamic="force-dynamic";

const supabaseUrl=(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||"").replace(/\/$/,"");
const publishableKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||"";
const serviceKey=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY||"";

function json(data:unknown,status=200){
 return NextResponse.json(data,{status,headers:{"Cache-Control":"no-store, private","Vary":"Authorization"}});
}
function supabaseHeaders(extra:Record<string,string>={}){
 return {apikey:serviceKey,Authorization:"Bearer "+serviceKey,"Content-Type":"application/json",...extra};
}
function phoneVariants(phone:string){
 const digits=phone.replace(/[^0-9]/g,"");
 const variants=new Set<string>();
 if(digits.length>=10&&digits.length<=15)variants.add(digits);
 if(digits.length===10)variants.add("91"+digits);
 if(digits.length===12&&digits.startsWith("91"))variants.add(digits.slice(2));
 return [...variants];
}

export async function GET(request:NextRequest){
 if(!supabaseUrl||!publishableKey||!serviceKey)return json({error:"Customer account lookup is not configured on the server."},503);
 const authorization=request.headers.get("authorization")||"";
 const accessToken=authorization.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!accessToken)return json({error:"Verify your mobile number before viewing order history."},401);

 try{
  // Validate the Supabase access token with Auth. Never trust a phone number supplied in the URL or request body.
  const authResponse=await fetch(supabaseUrl+"/auth/v1/user",{
   headers:{apikey:publishableKey,Authorization:"Bearer "+accessToken},
   cache:"no-store"
  });
  if(!authResponse.ok)return json({error:"Your phone verification has expired. Please sign in again."},401);
  const authUser=await authResponse.json();
  const verifiedPhone=String(authUser?.phone||"");
  if(!verifiedPhone)return json({error:"This account does not have a verified mobile number."},403);

  const variants=phoneVariants(verifiedPhone);
  if(!variants.length)return json({error:"The verified phone number is not valid."},400);

  const contactsParams=new URLSearchParams({
   select:"id,full_name,phone,email,city,address,updated_at",
   phone_normalized:"in.("+variants.join(",")+")",
   order:"updated_at.desc"
  });
  const contactsResponse=await fetch(supabaseUrl+"/rest/v1/customer_contacts?"+contactsParams.toString(),{
   headers:supabaseHeaders(),cache:"no-store"
  });
  const contacts=await contactsResponse.json().catch(()=>null);
  if(!contactsResponse.ok)throw new Error(contacts?.message||"Could not find your saved customer profile.");

  const contactRows=Array.isArray(contacts)?contacts:[];
  const contactIds=[...new Set(contactRows.map((row:any)=>String(row.id)).filter(Boolean))];
  let orders:any[]=[];
  if(contactIds.length){
   const orderParams=new URLSearchParams({
    select:"id,order_number,status,payment_status,payment_method,total_amount,currency,items,shipping_address,created_at,expected_delivery_date",
    customer_id:"in.("+contactIds.join(",")+")",
    order:"created_at.desc",
    limit:"100"
   });
   const ordersResponse=await fetch(supabaseUrl+"/rest/v1/orders?"+orderParams.toString(),{
    headers:supabaseHeaders(),cache:"no-store"
   });
   const orderRows=await ordersResponse.json().catch(()=>null);
   if(!ordersResponse.ok)throw new Error(orderRows?.message||"Could not load your previous orders.");
   orders=Array.isArray(orderRows)?orderRows:[];
  }

  const primary=contactRows[0]||null;
  const profile=primary?{
   full_name:primary.full_name,
   phone:primary.phone,
   email:primary.email,
   city:primary.city,
   address:primary.address
  }:null;

  return json({phone:verifiedPhone,profile,orders});
 }catch(error:any){
  return json({error:error?.message||"Could not load your customer details."},500);
 }
}
