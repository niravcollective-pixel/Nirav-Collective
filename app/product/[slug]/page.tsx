"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useParams} from "next/navigation";
import {createClient} from "@/lib/supabase/client";
import {Heart,ShoppingBag,ChevronLeft,ChevronRight,Star,ArrowLeft,ShieldCheck} from "lucide-react";
import {formatINR} from "@/lib/store";
import SiteFooter from "@/app/site-footer";

type Product={id:string;name:string;slug:string;category:string;price:number;compare_at_price:number|null;image_url:string;images?:string[];description:string;is_active:boolean;is_featured:boolean;track_inventory?:boolean;inventory_quantity?:number};
type RelatedProduct={id:string;name:string;slug:string;category:string;price:number;image_url:string};
type ProductReview={id:string;customer_name:string;customer_photo_url:string;rating:number;review_text:string;is_verified:boolean;created_at:string};

export default function ProductDetailPage(){
 const params=useParams();
 const slug=String(params.slug||"");
 const [product,setProduct]=useState<Product|null>(null);
 const [relatedProducts,setRelatedProducts]=useState<RelatedProduct[]>([]);
 const [reviews,setReviews]=useState<ProductReview[]>([]);
 const [isAdmin,setIsAdmin]=useState(false);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [imageIndex,setImageIndex]=useState(0);
 const [quantity,setQuantity]=useState(1);
 const [added,setAdded]=useState(false);
 const [wishlist,setWishlist]=useState(false);
 const [stockMessage,setStockMessage]=useState("");

 useEffect(()=>{
  let alive=true;
  (async()=>{
   try{
    const supabase=createClient();
    const {data,error}=await supabase.from("products").select("*").eq("slug",slug).eq("is_active",true).single();
    if(error||!data)throw error||new Error("Product could not be loaded.");
    if(!alive)return;
    setProduct(data as Product);
    const [{data:related,error:relatedError},{data:reviewRows,error:reviewError},{data:authData}] = await Promise.all([
     supabase.from("products").select("id,name,slug,category,price,image_url").eq("is_active",true).eq("category",data.category).neq("id",data.id).order("is_featured",{ascending:false}).order("sort_order",{ascending:true}).limit(4),
     supabase.from("customer_reviews").select("id,customer_name,customer_photo_url,rating,review_text,is_verified,created_at").eq("product_id",data.id).eq("is_active",true).order("created_at",{ascending:false}),
     supabase.auth.getUser()
    ]);
    if(alive){
     setRelatedProducts((related||[]) as RelatedProduct[]);
     setReviews((reviewRows||[]) as ProductReview[]);
     setIsAdmin(authData.user?.app_metadata?.role==="admin");
     if(relatedError)console.warn("Related products could not be loaded:",relatedError.message);
     if(reviewError)console.warn("Product reviews could not be loaded:",reviewError.message);
    }
    const {data:auth}=await supabase.auth.getUser();
    if(auth.user){
     const {data:saved}=await supabase.from("customer_wishlist").select("product_id").eq("user_id",auth.user.id).eq("product_id",data.id);
     if(alive&&saved?.length)setWishlist(true);
    }
   }catch(e:any){
    if(alive)setError(e.message||"Product could not be loaded.");
   }finally{
    if(alive)setLoading(false);
   }
  })();
  try{
   const list=JSON.parse(localStorage.getItem("nirav-wishlist")||"[]");
   setWishlist(list.some((p:any)=>p.slug===slug));
  }catch{}
  return()=>{alive=false};
 },[slug]);

 const images=product?Array.from(new Set([...(product.images||[]),product.image_url].filter(Boolean))).slice(0,4):[];
 const outOfStock=Boolean(product?.track_inventory&&Number(product.inventory_quantity||0)<=0);
 const averageRating=reviews.length?reviews.reduce((total,review)=>total+Number(review.rating||0),0)/reviews.length:0;

 function addToCart(buyNow=false){
  if(!product)return;
  const item={...product};
  const stock=Number(item.inventory_quantity||0);
  if(item.track_inventory&&stock<=0){setStockMessage("Available soon. This product is currently out of stock.");return;}
  const current=JSON.parse(localStorage.getItem("nirav-cart")||"[]");
  const existing=current.find((x:any)=>x.product.id===item.id);
  if(buyNow){
   const next=existing?current.map((x:any)=>x.product.id===item.id?{...x,product:item,quantity}:x):[...current,{product:item,quantity}];
   localStorage.setItem("nirav-cart",JSON.stringify(next));
   setStockMessage("");
   window.location.href="/checkout";
   return;
  }
  if(item.track_inventory&&Number(existing?.quantity||0)+quantity>stock){
   setStockMessage(existing?"You already have "+existing.quantity+" unit(s) of this product in your bag. Proceed to checkout to purchase it.":"Only "+stock+" unit(s) are currently available.");
   return;
  }
  setStockMessage("");
  localStorage.setItem("nirav-cart",JSON.stringify(existing?current.map((x:any)=>x.product.id===item.id?{...x,quantity:x.quantity+quantity}:x):[...current,{product:item,quantity}]));
  setAdded(true);
 }

 async function toggleWishlist(){
  if(!product)return;
  const current=JSON.parse(localStorage.getItem("nirav-wishlist")||"[]");
  const next=wishlist?current.filter((p:any)=>p.id!==product.id):[...current,product];
  const client=createClient();
  const {data:{user}}=await client.auth.getUser();
  localStorage.setItem("nirav-wishlist",JSON.stringify(next));
  setWishlist(!wishlist);
  if(!wishlist){
   if(!user){window.location.href="/account?mode=register&reason=wishlist";return;}
   const {error}=await client.from("customer_wishlist").upsert({user_id:user.id,product_id:product.id},{onConflict:"user_id,product_id"});
   if(error){setStockMessage("Could not save your wishlist. Please try again.");return;}
  }else if(user){
   const {error}=await client.from("customer_wishlist").delete().eq("user_id",user.id).eq("product_id",product.id);
   if(error){setStockMessage("Could not update your wishlist. Please try again.");return;}
  }
 }

 if(loading)return <main className="product-detail-state">Loading product…</main>;
 if(!product)return <main className="product-detail-state"><h1>Product not found</h1><p>{error}</p><Link href="/products">Return to collection</Link></main>;

 return <main className="product-detail-page">
  <header className="detail-header">
   <Link href="/" className="detail-logo">NIRAV<small>Wear your worth</small></Link>
   <nav><Link href="/">Home</Link><Link href="/products">All Collections</Link><Link href="/checkout"><ShoppingBag size={18}/> Bag</Link></nav>
  </header>
  <div className="detail-navigation-row"><Link href="/products" className="detail-continue-link"><ArrowLeft size={14}/> Continue shopping</Link></div>
  <div className="detail-breadcrumb"><Link href="/">Home</Link> / <Link href="/products">{product.category}</Link> / {product.name}</div>
  <section className="detail-layout">
   <div className="detail-gallery">
    <div className="detail-main-image">
     <img src={images[imageIndex]||product.image_url} alt={product.name}/>
     {images.length>1&&<><button className="gallery-arrow prev" aria-label="Previous image" onClick={()=>setImageIndex((imageIndex+images.length-1)%images.length)}><ChevronLeft/></button><button className="gallery-arrow next" aria-label="Next image" onClick={()=>setImageIndex((imageIndex+1)%images.length)}><ChevronRight/></button></>}
    </div>
    <div className="detail-thumbnails">{images.map((src,i)=><button className={i===imageIndex?"active":""} key={src} onClick={()=>setImageIndex(i)}><img src={src} alt={product.name+" view "+(i+1)}/></button>)}</div>
   </div>
   <div className="detail-info">
    <p className="eyebrow">{product.category}</p>
    <h1>{product.name}</h1>
    {reviews.length>0&&<a className="detail-rating-summary" href="#product-reviews"><span>{"★".repeat(Math.round(averageRating))}</span><b>{averageRating.toFixed(1)}</b><small>({reviews.length} {reviews.length===1?"review":"reviews"})</small></a>}
    <div className="detail-price">{formatINR(product.price)} {product.compare_at_price&&<del>{formatINR(product.compare_at_price)}</del>}</div>
    <p className="detail-description">{product.description||"Designed to bring effortless elegance to your everyday style. A beautiful addition to your jewellery collection."}</p>
    {product.track_inventory&&<p className={outOfStock?"detail-stock-status sold-out":"detail-stock-status"}>{outOfStock?"Available soon":`${product.inventory_quantity} ${Number(product.inventory_quantity)===1?"piece":"pieces"} available`}</p>}
    <div className="detail-quantity"><span>Quantity</span><button disabled={outOfStock} onClick={()=>setQuantity(Math.max(1,quantity-1))}>−</button><b>{quantity}</b><button disabled={outOfStock} onClick={()=>setQuantity(Math.min(product.track_inventory?Number(product.inventory_quantity||0):99,quantity+1))}>+</button></div>
    <button className="detail-buy" disabled={outOfStock} onClick={()=>addToCart(true)}>{outOfStock?"Available soon":"Buy Now"}</button>
    <button className="detail-add" disabled={outOfStock} onClick={()=>addToCart(false)}><ShoppingBag size={17}/>{outOfStock?"Available soon":"Add to Cart"}</button>
    {stockMessage&&<p className="detail-stock-message">{stockMessage} {stockMessage.includes("Proceed to checkout")&&<Link href="/checkout">Go to checkout →</Link>}</p>}
    <button className="detail-wish" onClick={toggleWishlist}><Heart size={17} fill={wishlist?"currentColor":"none"}/>{wishlist?"Saved to Wishlist":"Add to Wishlist"}</button>
    {added&&<p className="detail-added">Added to your bag. <Link href="/checkout">Proceed to checkout →</Link></p>}
    <div className="detail-promises"><p>✦ Anti-tarnish finish</p><p>✦ Water resistant everyday wear</p><p>✦ Pan India delivery</p><p>✦ Secure checkout support</p></div>
    <section className="detail-payment-strip" aria-label="Secure payment methods">
     <div className="detail-payment-heading"><ShieldCheck size={18}/><div><b>Guarantee safe & secure checkout</b><small>Payments processed securely by Razorpay</small></div></div>
     <div className="detail-payment-logos">
      <span className="payment-logo google-pay" aria-label="Google Pay">
       <svg viewBox="0 0 116 40" role="img" aria-hidden="true" focusable="false">
        <path d="M35 9.5A18.5 18.5 0 0 0 12 8" fill="none" stroke="#EA4335" strokeWidth="8" strokeLinecap="round"/>
        <path d="M12 8A18.5 18.5 0 0 0 8 31" fill="none" stroke="#FBBC04" strokeWidth="8" strokeLinecap="round"/>
        <path d="M8 31A18.5 18.5 0 0 0 37 34" fill="none" stroke="#34A853" strokeWidth="8" strokeLinecap="round"/>
        <path d="M37 34A18.5 18.5 0 0 0 41 21H24" fill="none" stroke="#4285F4" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
        <text x="54" y="30" fill="#3C4043" fontFamily="Arial, Helvetica, sans-serif" fontSize="28" fontWeight="500">Pay</text>
       </svg>
      </span>
      <span className="payment-logo amazon-pay">amazon<span>pay</span><sup>*</sup></span>
      <span className="payment-logo visa">VISA</span>
      <span className="payment-logo mastercard"><i></i><i></i><b>mastercard</b></span>
      <span className="payment-logo upi">UPI</span>
     </div>
     <small className="detail-payment-note">Google Pay is available through UPI. Amazon Pay is an optional Razorpay wallet and appears only after activation and integration on the merchant account.</small>
    </section>
   </div>
  </section>

  <section className="detail-related-section">
   <div className="detail-section-heading"><div><p className="eyebrow">YOU MAY ALSO LOVE</p><h2>Related products</h2></div><Link href="/products">View all jewellery <ArrowLeft size={14}/></Link></div>
   {relatedProducts.length?<div className="detail-related-grid">{relatedProducts.map(item=><article className="detail-related-card" key={item.id}><Link href={"/product/"+item.slug} className="detail-related-image"><img src={item.image_url} alt={item.name}/></Link><div><small>{item.category}</small><Link href={"/product/"+item.slug} className="detail-related-name">{item.name}</Link><b>{formatINR(item.price)}</b></div></article>)}</div>:<p className="detail-empty-related">New pieces are being added to the collection. <Link href="/products">Explore all jewellery.</Link></p>}
  </section>

  <section className="detail-reviews-section" id="product-reviews">
   <div className="detail-section-heading"><div><p className="eyebrow">REAL WORDS, REAL STYLE</p><h2>Customer reviews</h2></div>{reviews.length>0&&<div className="detail-review-total"><span>★</span><b>{averageRating.toFixed(1)}/5</b><small>{reviews.length} {reviews.length===1?"review":"reviews"}</small></div>}</div>
   {isAdmin&&<div className="detail-admin-review-link"><span>Manage feedback for this jewellery piece</span><Link href="/admin">Add or edit reviews in Admin Portal ↗</Link></div>}
   {reviews.length?<div className="detail-review-grid">{reviews.map(review=><article className="detail-review-card" key={review.id}><div className="detail-review-top">{review.customer_photo_url?<img src={review.customer_photo_url} alt={review.customer_name}/>:<span className="detail-review-initial">{review.customer_name.trim().charAt(0).toUpperCase()}</span>}<div><b>{review.customer_name}</b><small>{new Date(review.created_at).toLocaleDateString("en-IN",{month:"short",year:"numeric"})}{review.is_verified?" · Verified buyer":""}</small></div></div><div className="detail-review-stars" aria-label={review.rating+" out of 5 stars"}>{"★".repeat(Math.max(0,Math.min(5,Number(review.rating)||0)))}</div><p>{review.review_text}</p></article>)}</div>:<div className="detail-no-reviews"><span>☆ ☆ ☆ ☆ ☆</span><p>There are no reviews for this piece yet.</p>{isAdmin&&<Link href="/admin">Add the first product review in Admin Portal →</Link>}</div>}
  </section>
  <SiteFooter/>
 </main>;
}
