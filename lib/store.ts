import { createClient } from "./supabase/client";

export type StoreProduct = {
  id: string; name: string; slug: string; category: string; price: number;
  compare_at_price: number | null; image_url: string; description: string;
  is_active: boolean; is_featured: boolean; sort_order: number;
};
export type StoreCategory = { id:string; name:string; slug:string; image_url:string; is_active:boolean; sort_order:number };
export type StoreSection = { id:string; section_key:string; title:string; subtitle:string; image_url:string; button_text:string; button_url:string; is_active:boolean; sort_order:number };

export async function getStorefrontData() {
  const supabase = createClient();
  const [products,categories,sections] = await Promise.all([
    supabase.from("products").select("*").eq("is_active",true).order("sort_order"),
    supabase.from("categories").select("*").eq("is_active",true).order("sort_order"),
    supabase.from("homepage_sections").select("*").eq("is_active",true).order("sort_order")
  ]);
  return { products: (products.data || []) as StoreProduct[], categories:(categories.data || []) as StoreCategory[], sections:(sections.data || []) as StoreSection[], error: products.error || categories.error || sections.error };
}
export function formatINR(value:number){return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(value);}
