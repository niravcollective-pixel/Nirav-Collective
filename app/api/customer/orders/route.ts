import {NextRequest,NextResponse} from "next/server";

export const runtime="nodejs";
export const dynamic="force-dynamic";

const supabaseUrl=(process.env.NEXT_PUBLIC_SUPABASE_URL||process.env.SUPABASE_URL||"").replace(/\/$/,"");
const publishableKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||"";

function json(data:unknown,status=200){
 return NextResponse.json(data,{status,headers:{"Cache-Control":"no-store, private","Vary":"Authorization"}});
}

export async function GET(request:NextRequest){
 if(!supabaseUrl||!publishableKey)return json({error:"Customer account lookup is not configured."},503);
 const authorization=request.headers.get("authorization")||"";
 const accessToken=authorization.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!accessToken)return json({error:"Verify your mobile number before viewing order history."},401);

 try{
  // The database function derives the lookup phone from auth.uid() and the verified auth.users.phone.
  // No caller-supplied phone number or service-role key is used for customer history.
  const response=await fetch(supabaseUrl+"/rest/v1/rpc/get_nirav_customer_history",{
   method:"POST",
   headers:{
    apikey:publishableKey,
    Authorization:"Bearer "+accessToken,
    "Content-Type":"application/json"
   },
   body:"{}",
   cache:"no-store"
  });
  const data=await response.json().catch(()=>null);
  if(!response.ok){
   const message=String(data?.message||data?.details||"");
   if(response.status===401||response.status===403)return json({error:"Your phone verification has expired. Please sign in again."},401);
   if(message.includes("verified mobile number")||message.includes("Sign in with your verified"))return json({error:message},403);
   throw new Error(message||"Could not load your order history.");
  }
  return json(data);
 }catch(error:any){
  return json({error:error?.message||"Could not load your customer details."},500);
 }
}
