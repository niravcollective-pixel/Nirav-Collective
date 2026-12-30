import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
const response=()=>NextResponse.json({error:"Customer order history now requires a NIRAV account. Sign in with your mobile number and password."},{status:410,headers:{"Cache-Control":"no-store"}});
export async function GET(){return response();}
export async function POST(){return response();}
