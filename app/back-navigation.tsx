"use client";

import {useEffect,useRef} from "react";
import {usePathname,useRouter} from "next/navigation";

export default function BackNavigation(){
 const pathname=usePathname();
 const router=useRouter();
 const currentPath=useRef(pathname);
 const previousPath=useRef<string|null>(null);

 useEffect(()=>{
  if(currentPath.current!==pathname){
   previousPath.current=currentPath.current;
   currentPath.current=pathname;
  }
 },[pathname]);

 // The storefront home page already is the navigation root. Admin pages have
 // their own sidebar and "Back to storefront" navigation.
 if(!pathname||pathname==="/"||pathname.startsWith("/admin")||pathname.startsWith("/api"))return null;

 function goBack(){
  const previous=previousPath.current;
  if(previous&&previous!==pathname){
   router.push(previous);
   return;
  }

  // Sensible destinations when a shopper opens a deep link directly.
  if(pathname.startsWith("/product/"))router.push("/products");
  else if(pathname==="/checkout")router.push("/products");
  else router.push("/");
 }

 return (
  <button
   type="button"
   className="nirav-global-back"
   onClick={goBack}
   aria-label="Go back to the previous page"
   title="Go back"
  >
   <span aria-hidden="true">←</span>
   <span>Back</span>
  </button>
 );
}
