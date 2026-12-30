"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
import {Heart,ShoppingBag,Search,UserRound,Menu,ChevronDown,ChevronRight,Grid2X2,List,SlidersHorizontal,X,Instagram} from "lucide-react";
import {formatINR} from "@/lib/store";

const photo=(id:string)=>`https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=85`;
const fallback:Product[]=[
 {id:"1",name:"Lumina Solitaire Pendant",price:890,compare_at_price:1190,image_url:photo("photo-1599643478518-a784e5dc4c8f"),category:"Necklaces",material:"Gold Plated",occasion:"Everyday"},
 {id:"2",name:"Eternity Diamond Ring",price:1250,compare_at_price:1590,image_url:photo("photo-1605100804763-247f67b3557e"),category:"Rings",material:"Silver",occasion:"Party"},
 {id:"3",name:"Classic Tennis Bracelet",price:1890,compare_at_price:2290,image_url:photo("photo-1611652022419-a9419f74343d"),category:"Bracelets",material:"Gold Plated",occasion:"Everyday"},
 {id:"4",name:"Halo Diamond Earrings",price:1150,compare_at_price:1450,image_url:photo("photo-1535632066927-ab7c9ab60908"),category:"Earrings",material:"Silver",occasion:"Party"},
 {id:"5",name:"Golden Hoops",price:990,compare_at_price:null,image_url:photo("photo-1611591437281-460bfbe1220a"),category:"Earrings",material:"Gold Plated",occasion:"Everyday"},
 {id:"6",name:"Everyday Chain",price:1090,compare_at_price:null,image_url:photo("photo-1617038220319-276d3cfab638"),category:"Necklaces",material:"Gold Plated",occasion:"Casual"}
];
type Product={id:string;name:string;slug?:string;price:number;compare_at_price:number|null;image_url:string;category:string;description?:string;is_featured?:boolean;material?:string;occasion?:string;materials?:string[];occasions?:string[];material_filter_enabled?:boolean;occasion_filter_enabled?:boolean;is_active?:boolean;track_inventory?:boolean;inventory_quantity?:number};
const categories=["All Collections","Necklaces","Earrings","Rings","Bracelets","New Arrivals"];
const inferProductAttributes=(product:Product)=>{
 const text=((product.name||"")+" "+(product.description||"")).toLowerCase();
 const materialRules:[RegExp,string][]=[
  [/stainless steel|316l|surgical steel/,"Stainless Steel"],
  [/sterling silver|\bsilver\b|\b925\b/,"Silver"],
  [/gold[- ]?plated|gold[- ]?tone|\b18k\b|\b14k\b|\b22k\b|\b24k\b/,"Gold Plated"],
  [/\bbrass\b/,"Brass"],[/\balloy\b/,"Alloy"],[/\bpearl\b/,"Pearl"],[/\bresin\b/,"Resin"]
 ];
 const occasionRules:[RegExp,string][]=[
  [/\bwedding\b|\bbridal\b|\bbride\b|\bengagement\b/,"Wedding"],
  [/\bparty\b|\bevening\b|\bcocktail\b/,"Party"],
  [/\bfestive\b|\bfestival\b|\bcelebration\b/,"Festive"],
  [/\boffice\b|\bworkwear\b|\bprofessional\b/,"Office"],
  [/\bcasual\b|\bweekend\b|\btravel\b/,"Casual"],
  [/\beveryday\b|\bdaily\b|\bevery day\b/,"Everyday"]
 ];
 const materials=Array.isArray(product.materials)&&product.materials.length?product.materials:(product.material?[product.material]:materialRules.filter(([pattern])=>pattern.test(text)).map(([,value])=>value));
 const occasions=Array.isArray(product.occasions)&&product.occasions.length?product.occasions:(product.occasion?[product.occasion]:occasionRules.filter(([pattern])=>pattern.test(text)).map(([,value])=>value));
 return {...product,materials,occasions};
};
export default function ProductsPage(){
 const [items,setItems]=useState<Product[]>(fallback.map(inferProductAttributes)),[category,setCategory]=useState("All Collections"),[query,setQuery]=useState(""),[minPrice,setMinPrice]=useState(0),[maxPrice,setMaxPrice]=useState(500000),[sort,setSort]=useState("newest"),[materials,setMaterials]=useState<string[]>([]),[occasions,setOccasions]=useState<string[]>([]),[availableOnly,setAvailableOnly]=useState(false),[wishlist,setWishlist]=useState<string[]>([]),[added,setAdded]=useState(""),[mobileFilters,setMobileFilters]=useState(false),[view,setView]=useState<"grid"|"list">("grid"),[menuOpen,setMenuOpen]=useState(false);
 useEffect(()=>{const params=new URLSearchParams(window.location.search);const c=params.get("category");if(c)setCategory(c==="All"||c==="All Collections"?"All Collections":c);try{setWishlist(JSON.parse(localStorage.getItem("nirav-wishlist")||"[]").map((x:any)=>x.id))}catch{};try{const supabase=createClient();supabase.auth.getUser().then(async({data})=>{if(!data.user)return;const {data:saved}=await supabase.from("customer_wishlist").select("product_id").eq("user_id",data.user.id);const ids=(saved||[]).map((row:any)=>row.product_id);if(!ids.length){setWishlist([]);localStorage.setItem("nirav-wishlist","[]");return;}const {data:productsSaved}=await supabase.from("products").select("id").in("id",ids);if(productsSaved){setWishlist(productsSaved.map((item:any)=>item.id));}}).catch(()=>{});supabase.from("products").select("*").eq("is_active",true).order("sort_order").then(({data})=>{if(data?.length)setItems((data as Product[]).map(inferProductAttributes))})}catch{}},[]);
 const materialOptions=["Gold Plated","Silver","Stainless Steel","Brass","Alloy","Pearl","Resin","Other"];
 const occasionOptions=["Everyday","Casual","Party","Wedding","Office","Festive","Travel","Other"];
 const filtered=useMemo(()=>{let list=items.filter(p=>(category==="All Collections"||(category==="New Arrivals"?Boolean(p.is_featured):p.category?.toLowerCase()===category.toLowerCase()))&&p.name.toLowerCase().includes(query.toLowerCase())&&p.price>=minPrice&&p.price<=maxPrice&&(!materials.length||(p.material_filter_enabled!==false&&(p.materials||[]).some(value=>materials.includes(value))))&&(!occasions.length||(p.occasion_filter_enabled!==false&&(p.occasions||[]).some(value=>occasions.includes(value))))&&(!availableOnly||!p.track_inventory||Number(p.inventory_quantity||0)>0));if(sort==="price-low")list.sort((a,b)=>a.price-b.price);if(sort==="price-high")list.sort((a,b)=>b.price-a.price);if(sort==="name")list.sort((a,b)=>a.name.localeCompare(b.name));return list},[items,category,query,minPrice,maxPrice,sort,materials,occasions,availableOnly]);
 const toggle=(value:string,values:string[],setter:(v:string[])=>void)=>setter(values.includes(value)?values.filter(x=>x!==value):[...values,value]);
 function add(p:Product){try{const stock=Number(p.inventory_quantity||0);if(p.track_inventory&&stock<=0){setAdded(p.name+" is currently out of stock. Available soon.");return;}const cart=JSON.parse(localStorage.getItem("nirav-cart")||"[]");const old=cart.find((x:any)=>x.product.id===p.id);if(p.track_inventory&&(Number(old?.quantity||0)+1)>stock){setAdded("Only "+stock+" units of "+p.name+" are available.");return;}localStorage.setItem("nirav-cart",JSON.stringify(old?cart.map((x:any)=>x.product.id===p.id?{...x,quantity:x.quantity+1}:x):[...cart,{product:p,quantity:1}]));setAdded(p.name+" added to bag")}catch{setAdded("Could not update your bag")}}
 async function wish(p:Product){
  const current=JSON.parse(localStorage.getItem("nirav-wishlist")||"[]");
  const saved=wishlist.includes(p.id);
  const next=saved?current.filter((x:any)=>x.id!==p.id):[...current,p];
  const client=createClient();
  const {data:{user}}=await client.auth.getUser();
  setWishlist(next.map((x:any)=>x.id));
  localStorage.setItem("nirav-wishlist",JSON.stringify(next));
  if(!saved){
   if(!user){window.location.href="/account?mode=register&reason=wishlist";return;}
   const {error}=await client.from("customer_wishlist").upsert({user_id:user.id,product_id:p.id},{onConflict:"user_id,product_id"});
   if(error){setAdded("Could not save your wishlist. Please try again.");return;}
  }else if(user){
   const {error}=await client.from("customer_wishlist").delete().eq("user_id",user.id).eq("product_id",p.id);
   if(error){setAdded("Could not update your wishlist. Please try again.");return;}
  }
 }
 const reset=()=>{setCategory("All Collections");setQuery("");setMinPrice(0);setMaxPrice(500000);setSort("newest");setMaterials([]);setOccasions([]);setAvailableOnly(false)};
 const FilterPanel=()=> <aside className="shop-filters"><div className="filter-heading"><strong>Filter Products</strong><SlidersHorizontal size={17}/></div><div className="filter-group"><h3>Price Range</h3><div className="price-inputs"><label>₹ <input type="number" value={minPrice} min="0" onChange={e=>setMinPrice(Math.max(0,Number(e.target.value)))}/></label><span>—</span><label>₹ <input type="number" value={maxPrice} min={minPrice} onChange={e=>setMaxPrice(Math.max(minPrice,Number(e.target.value)))}/></label></div><input aria-label="Maximum price" className="price-range" type="range" min="0" max="500000" step="500" value={maxPrice} onChange={e=>setMaxPrice(Number(e.target.value))}/></div><div className="filter-group"><h3>Jewellery Type</h3>{categories.slice(1,5).map(c=><label className="filter-check" key={c}><input type="checkbox" checked={category===c} onChange={()=>setCategory(category===c?"All Collections":c)}/><span>{c}</span></label>)}</div><div className="filter-group"><h3>Material</h3>{materialOptions.map(m=><label className="filter-check" key={m}><input type="checkbox" checked={materials.includes(m)} onChange={()=>toggle(m,materials,setMaterials)}/><span>{m}</span></label>)}</div><div className="filter-group"><h3>Occasion</h3>{occasionOptions.map(o=><label className="filter-check" key={o}><input type="checkbox" checked={occasions.includes(o)} onChange={()=>toggle(o,occasions,setOccasions)}/><span>{o}</span></label>)}</div><div className="filter-group"><label className="filter-check"><input type="checkbox" checked={availableOnly} onChange={e=>setAvailableOnly(e.target.checked)}/><span>In stock only</span></label></div><button className="filter-apply" onClick={()=>setMobileFilters(false)}>Apply Filters</button><button className="filter-clear" onClick={reset}>Clear All</button></aside>;
 return <main className="shop-page">
  <div className="announcement"><div className="announcement-left"><span>♧ Pan India Delivery</span><i/><span>♢ Water Proof</span><i/><span>♡ Anti-Tarnish</span><i/><span>✧ Hypoallergenic</span></div><div className="announcement-right">✦ Free Shipping on All Orders Over ₹1,000 ✦</div></div>
  <header className="site-header"><button className="mobile-menu icon-button" aria-label="Open menu" onClick={()=>setMenuOpen(!menuOpen)}>{menuOpen?<X/>:<Menu/>}</button><Link className="brand" href="/"><span>NIRAV</span><small>Wear your worth</small></Link><nav className={menuOpen?"nav-links open":"nav-links"}><Link href="/">Home</Link><Link className="active" href="/products">Shop <ChevronDown size={13}/></Link><Link href="/#collections">Collections <ChevronDown size={13}/></Link><Link href="/#about">About Us</Link><Link href="/#contact">Contact</Link></nav><div className="header-actions"><Link className="icon-button" aria-label="Search products" href="#shop-search"><Search/></Link><Link className="icon-button" aria-label="Account" href="/account"><UserRound/></Link><Link className="icon-button" aria-label="Wishlist" href="/account"><Heart/></Link><Link className="icon-button" aria-label="Shopping bag" href="/checkout"><ShoppingBag/></Link></div></header>
  <section className="shop-hero"><div><p className="eyebrow">OUR COLLECTIONS</p><h1>Explore <em>Jewellery</em></h1><p>Discover timeless designs crafted for every occasion.</p><div className="shop-breadcrumb"><Link href="/">Home</Link><ChevronRight size={13}/>Products</div></div><div className="shop-hero-image" role="img" aria-label="Elegant NIRAV necklace"/></section>
  <section className="shop-category-tabs">{categories.map(c=><button key={c} className={category===c?"selected":""} onClick={()=>setCategory(c)}>{c==="All Collections"?"◇":c==="Necklaces"?"♧":c==="Earrings"?"✧":c==="Rings"?"◯":c==="Bracelets"?"♧":"✦"}<span>{c}</span></button>)}</section>
  <section className="shop-content" id="shop-search"><div className="shop-title"><p className="eyebrow">THE NIRAV EDIT</p><h2>{category==="All Collections"?"All Jewellery":category}</h2><p>Find the piece that feels like you.</p></div><button className="mobile-filter-toggle" onClick={()=>setMobileFilters(!mobileFilters)}><SlidersHorizontal size={16}/> Filter & Sort</button><div className="shop-toolbar"><div className="shop-search"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search jewellery, styles and more..." aria-label="Search jewellery"/></div><span className="result-count">Showing {filtered.length} of {items.length} products</span><label className="sort-control">Sort by: <select value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Newest First</option><option value="price-low">Price: Low to High</option><option value="price-high">Price: High to Low</option><option value="name">Name A–Z</option></select></label><div className="view-toggle"><button className={view==="grid"?"active":""} onClick={()=>setView("grid")} aria-label="Grid view"><Grid2X2 size={17}/></button><button className={view==="list"?"active":""} onClick={()=>setView("list")} aria-label="List view"><List size={17}/></button></div></div><div className="shop-layout"><div className="desktop-filter-wrap"><FilterPanel/></div><div className={"shop-products "+(view==="list"?"list-view":"")}>
 {filtered.map(p=><article className="shop-product-card" key={p.id}><div className="shop-product-image"><Link href={"/product/"+(p.slug||p.id)}><img src={p.image_url} alt={p.name} loading="lazy"/></Link><button className={wishlist.includes(p.id)?"wish active":"wish"} aria-label="Add to wishlist" onClick={()=>wish(p)}><Heart size={17} fill={wishlist.includes(p.id)?"currentColor":"none"}/></button>{p.track_inventory&&Number(p.inventory_quantity||0)<=0?<span className="shop-stock-badge">Available soon</span>:p.is_featured&&<span className="product-tag">New</span>}</div><div className="shop-product-info"><small>{p.category}</small><h3><Link href={"/product/"+(p.slug||p.id)}>{p.name}</Link></h3><strong>{formatINR(p.price)}</strong>{p.compare_at_price&&<del>{formatINR(p.compare_at_price)}</del>}{p.track_inventory&&Number(p.inventory_quantity||0)<=0?<span className="shop-out-of-stock">Available soon</span>:<button className="shop-add-cart" onClick={()=>add(p)}><ShoppingBag size={15}/> Add to Cart</button>}</div></article>)}
 {filtered.length===0&&<div className="shop-empty"><h3>No jewellery found</h3><p>Try another search or clear your filters.</p><button className="filter-apply" onClick={reset}>Clear Filters</button></div>}
 </div></div>{mobileFilters&&<div className="mobile-filter-overlay" role="presentation" onClick={()=>setMobileFilters(false)}><section className="mobile-filter-drawer" role="dialog" aria-modal="true" aria-label="Filter products" onClick={e=>e.stopPropagation()}><header><div><span className="drawer-kicker">REFINE YOUR SEARCH</span><h2>Filters</h2></div><button className="drawer-close" aria-label="Close filters" onClick={()=>setMobileFilters(false)}><X size={19}/></button></header><FilterPanel/></section></div>}{added&&<p className="shop-feedback">{added} · <Link href="/checkout">View bag</Link></p>}</section>
  <footer className="shop-footer"><span>© NIRAV · Wear your worth</span><Link href="/">Back to Home</Link><a href="https://www.instagram.com/" target="_blank" rel="noreferrer"><Instagram size={15}/> Instagram</a></footer>
  <style jsx>{`
   .shop-page{background:#fffdfa;color:#321b15;min-height:100vh}.shop-page .site-header{height:78px}.shop-page .brand span{font-family:'Playfair Display',Georgia,serif;font-size:39px;font-weight:600;letter-spacing:-3px;line-height:.85}.shop-page .brand small{font-family:'Playfair Display',Georgia,serif;font-size:12px;font-style:italic;margin-top:7px}
   .shop-hero{min-height:280px;display:grid;grid-template-columns:1fr 1fr;background:#f4e9df}.shop-hero>div:first-child{padding:48px 8% 35px 12%;align-self:center}.shop-hero h1{font:400 clamp(38px,4vw,56px)/1.1 'Playfair Display',Georgia,serif;margin:0 0 12px}.shop-hero h1 em{color:#855d4b}.shop-hero p:not(.eyebrow){font-size:14px;color:#66564d}.shop-breadcrumb{display:flex;align-items:center;gap:10px;margin-top:25px;font-size:12px}.shop-hero-image{min-height:280px;background:linear-gradient(90deg,#f4e9df 0%,transparent 28%),url('https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1200&q=90') center 48%/cover}
   .shop-category-tabs{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;padding:28px 5.5% 18px}.shop-category-tabs button{height:78px;border:1px solid #e9dfd6;border-radius:12px;background:#fbf6ef;color:#482015;display:flex;align-items:center;justify-content:center;gap:12px;font:16px 'Playfair Display',Georgia,serif;flex-wrap:wrap}.shop-category-tabs button.selected{background:#482015;color:white;border-color:#482015}.shop-category-tabs button span{white-space:nowrap}
   .shop-content{padding:25px 5.5% 55px}.shop-title .eyebrow{margin-bottom:7px}.shop-title h2{font:400 34px 'Playfair Display',Georgia,serif;margin:0 0 5px}.shop-title>p:last-child{font-size:12px;color:#776a62;margin:0 0 20px}.shop-toolbar{display:grid;grid-template-columns:minmax(220px,1fr) auto auto auto;align-items:center;gap:18px;margin-bottom:20px}.shop-search{height:43px;border:1px solid #ded2c8;border-radius:7px;background:white;display:flex;align-items:center;gap:10px;padding:0 13px;color:#5b4a40}.shop-search input{border:0;outline:0;width:100%;font:13px 'DM Sans',sans-serif;color:#321b15}.result-count{font-size:11px;color:#776a62;white-space:nowrap}.sort-control{display:flex;align-items:center;gap:9px;font-size:12px;white-space:nowrap}.sort-control select{height:40px;border:1px solid #ded2c8;border-radius:6px;padding:0 10px;background:white;color:#321b15}.view-toggle{display:flex;border:1px solid #ded2c8;border-radius:6px;overflow:hidden}.view-toggle button{border:0;background:white;padding:9px 10px;color:#482015}.view-toggle button.active{background:#482015;color:white}.shop-layout{display:grid;grid-template-columns:245px minmax(0,1fr);gap:28px}.shop-filters{border:1px solid #e9dfd6;border-radius:12px;background:#fff;padding:18px 17px;height:max-content}.filter-heading{display:flex;justify-content:space-between;align-items:center;font-size:17px;margin-bottom:16px}.filter-group{padding:15px 0;border-top:1px solid #eee6df}.filter-group h3{font-size:13px;margin:0 0 12px}.price-inputs{display:flex;align-items:center;gap:8px}.price-inputs label{display:flex;align-items:center;gap:3px;border:1px solid #e3d8cf;border-radius:5px;padding:6px;font-size:11px;min-width:0}.price-inputs input{width:75px;border:0;outline:0;font:11px 'DM Sans';min-width:0}.price-range{width:100%;accent-color:#482015;margin-top:12px}.filter-check{display:flex;align-items:center;gap:9px;font-size:12px;margin:10px 0;color:#55463f}.filter-check input{accent-color:#482015;width:16px;height:16px}.filter-empty-hint{display:block;color:#8c7c71;font-size:10px;line-height:1.5;margin:6px 0}.filter-apply{width:100%;height:42px;background:#482015;color:white;border:0;border-radius:5px;font-size:12px}.filter-clear{display:block;margin:12px auto 0;border:0;background:none;text-decoration:underline;color:#654a3d;font-size:12px}.shop-products{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px 15px;align-content:start}.shop-product-card{border:1px solid #eee6df;border-radius:12px;padding:7px 7px 13px;min-width:0;background:#fff;overflow:hidden}.shop-product-image{position:relative;aspect-ratio:1/1.05;border-radius:9px;overflow:hidden;background:#f5eee7}.shop-product-image img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .4s}.shop-product-card:hover .shop-product-image img{transform:scale(1.04)}.shop-product-image .wish{position:absolute;right:9px;top:9px}.product-tag{position:absolute;left:9px;top:9px;background:#fff8ed;color:#482015;padding:5px 8px;border-radius:3px;font-size:9px}.shop-product-info{padding:9px 5px 0}.shop-product-info small{font-size:10px;color:#907b6b}.shop-product-info h3{font:500 14px 'Playfair Display',Georgia,serif;margin:4px 0 7px;min-height:34px}.shop-product-info>strong{font-size:13px;color:#482015}.shop-product-info>del{font-size:10px;color:#9a8d84;margin-left:7px}.shop-add-cart{width:100%;height:34px;margin-top:10px;border:0;border-radius:5px;background:#482015;color:white;display:flex;align-items:center;justify-content:center;gap:7px;font-size:11px}.shop-products.list-view{grid-template-columns:1fr}.shop-products.list-view .shop-product-card{display:grid;grid-template-columns:150px 1fr;gap:14px}.shop-products.list-view .shop-product-image{aspect-ratio:1}.shop-products.list-view .shop-product-info{align-self:center}.shop-empty{grid-column:1/-1;text-align:center;padding:65px 15px;border:1px dashed #ddcec2;border-radius:10px}.shop-empty h3{font:24px 'Playfair Display',serif;margin:0 0 8px}.shop-empty p{font-size:13px;color:#75675f;margin-bottom:20px}.shop-feedback{font-size:12px;color:#557044;margin:20px 0}.shop-feedback a{text-decoration:underline}.shop-footer{border-top:1px solid #eee6df;padding:22px 5.5%;display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#76665d}.shop-footer a:last-child{display:flex;align-items:center;gap:6px}.mobile-filter-toggle{display:none}
   @media(max-width:1000px){.shop-products{grid-template-columns:repeat(3,minmax(0,1fr))}.shop-toolbar{grid-template-columns:1fr auto auto}.result-count{grid-column:1/-1;grid-row:2}.shop-category-tabs{padding-left:3%;padding-right:3%}.shop-category-tabs button{font-size:13px;gap:6px}}
   @media(max-width:640px){.shop-page .announcement{height:31px}.shop-page .site-header{height:65px;padding:0 14px;display:grid;grid-template-columns:38px 1fr 120px}.shop-page .brand span{font-size:32px}.shop-page .brand small{font-size:10px;margin-top:5px}.shop-page .nav-links{top:65px}.shop-hero{grid-template-columns:1fr;min-height:0}.shop-hero>div:first-child{padding:30px 7% 24px}.shop-hero h1{font-size:38px}.shop-hero p:not(.eyebrow){font-size:12px}.shop-breadcrumb{margin-top:16px}.shop-hero-image{min-height:145px;background-position:center 43%}.shop-category-tabs{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:15px}.shop-category-tabs button{height:57px;font-size:13px;border-radius:8px}.shop-category-tabs button:first-child{grid-column:1/-1}.shop-content{padding:22px 15px 38px}.shop-title h2{font-size:29px}.shop-title>p:last-child{margin-bottom:14px}.mobile-filter-toggle{display:flex;align-items:center;justify-content:center;gap:7px;width:100%;height:39px;border:1px solid #ded2c8;background:#fff;border-radius:5px;color:#482015;font-size:12px;margin-bottom:12px}.shop-toolbar{grid-template-columns:1fr auto;gap:9px;margin-bottom:14px}.shop-search{grid-column:1/-1;height:41px}.result-count{grid-column:1;grid-row:2;font-size:10px}.sort-control{grid-column:1/-1;grid-row:3;justify-content:flex-end;font-size:11px}.sort-control select{height:35px}.view-toggle{grid-column:2;grid-row:2}.shop-layout{display:block}.shop-layout>div:first-child{display:none}.shop-layout>div.filters-mobile-open{display:block;margin-bottom:14px}.shop-filters{padding:14px}.shop-products{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 9px}.shop-product-card{padding:5px 5px 10px;border-radius:8px}.shop-product-image{aspect-ratio:1/1.12}.shop-product-info{padding:7px 3px 0}.shop-product-info h3{font-size:12px;min-height:30px}.shop-product-info>strong{font-size:12px}.shop-add-cart{height:32px;font-size:10px;margin-top:8px}.shop-products.list-view .shop-product-card{grid-template-columns:105px 1fr;gap:8px}.shop-products.list-view .shop-product-info h3{min-height:0}.shop-footer{padding:18px 15px;gap:10px;flex-wrap:wrap;font-size:10px}}

   /* NIRAV product listing refinement — desktop + app-like mobile */
   .shop-page{font-family:'DM Sans',Arial,sans-serif}
   .shop-page .announcement{min-height:34px;font-size:10px;letter-spacing:.15px}
   .shop-page .site-header{max-width:none;padding-left:5.5%;padding-right:5.5%;border-bottom:1px solid #eee5dc}
   .shop-hero{min-height:245px;max-height:290px;overflow:hidden}
   .shop-hero>div:first-child{padding-top:38px;padding-bottom:30px}
   .shop-hero h1{letter-spacing:-1.3px}
   .shop-category-tabs{display:flex;align-items:center;gap:10px;max-width:1440px;margin:0 auto;padding-top:22px;padding-bottom:12px}
   .shop-category-tabs button{height:48px;min-width:130px;padding:0 17px;border-radius:7px;flex:1;gap:8px;font:500 12px 'DM Sans',sans-serif;white-space:nowrap;transition:background .2s,border-color .2s}
   .shop-category-tabs button:hover{border-color:#b99a84;background:#f6eee6}
   .shop-category-tabs button.selected:hover{background:#482015;color:#fff}
   .shop-content{max-width:1440px;margin:0 auto;padding-top:22px}
   .shop-title h2{font-size:32px;letter-spacing:-.5px}
   .shop-toolbar{grid-template-columns:minmax(240px,1fr) auto auto auto;gap:14px;padding:12px 0 16px;border-bottom:1px solid #eee6df}
   .shop-search{height:42px;border-radius:6px}
   .shop-search:focus-within{border-color:#9b7661;box-shadow:0 0 0 3px rgba(72,32,21,.06)}
   .sort-control select{min-width:145px;font:12px 'DM Sans',sans-serif}
   .shop-layout{grid-template-columns:220px minmax(0,1fr);gap:24px}
   .shop-filters{border-radius:8px;padding:17px 15px;position:sticky;top:18px}
   .filter-heading{font-size:14px}
   .filter-group h3{font-size:12px}
   .filter-check{font-size:11px}
   .filter-check input{width:14px;height:14px}
   .shop-products{grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
   .shop-product-card{border:1px solid #eee6df;border-radius:8px;padding:7px 7px 11px;transition:transform .2s,box-shadow .2s}
   .shop-product-card:hover{transform:translateY(-3px);box-shadow:0 10px 24px rgba(50,27,21,.08)}
   .shop-product-image{aspect-ratio:1/1.08;border-radius:5px}
   .shop-product-image .wish{width:32px;height:32px;display:grid;place-items:center;border:0;border-radius:50%;background:#fff;box-shadow:0 2px 8px #00000012}
   .shop-product-info{padding:10px 4px 0}
   .shop-product-info small{font-size:9px;letter-spacing:.5px;text-transform:uppercase}
   .shop-product-info h3{font-size:14px;line-height:1.4;min-height:39px;margin:5px 0 7px}
   .shop-product-info>strong{font-size:13px}
   .shop-add-cart{height:35px;border-radius:4px;font:500 11px 'DM Sans',sans-serif;letter-spacing:.15px}
   .shop-add-cart:hover,.filter-apply:hover{background:#633324}
   .shop-footer{max-width:1440px;margin:0 auto}
   @media(min-width:1200px){.shop-products{grid-template-columns:repeat(4,minmax(0,1fr))}}
   @media(max-width:900px) and (min-width:641px){
     .shop-category-tabs{padding-left:3%;padding-right:3%;gap:7px}
     .shop-category-tabs button{min-width:0;padding:0 10px;font-size:11px}
     .shop-layout{grid-template-columns:190px minmax(0,1fr);gap:16px}
     .shop-products{grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
     .shop-toolbar{grid-template-columns:minmax(180px,1fr) auto;gap:10px}
     .result-count{grid-column:auto;grid-row:auto}
     .sort-control{grid-column:1/-1;justify-content:flex-end}
   }
   @media(max-width:640px){
     .shop-page .announcement{height:29px;min-height:29px;padding:0 10px;font-size:9px}
     .shop-page .announcement-left{gap:8px;white-space:nowrap;overflow:hidden}
     .shop-page .announcement-left span:nth-of-type(n+3),.shop-page .announcement-left i{display:none}
     .shop-page .announcement-right{font-size:8px;white-space:nowrap}
     .shop-page .site-header{height:62px;padding:0 13px;grid-template-columns:34px 1fr 112px;gap:4px}
     .shop-page .brand span{font-size:29px;letter-spacing:-2px}
     .shop-page .brand small{font-size:9px;margin-top:4px}
     .shop-page .header-actions{gap:5px}
     .shop-page .header-actions .icon-button{width:25px;height:30px;padding:4px}
     .shop-page .header-actions .icon-button svg{width:17px;height:17px}
     .shop-hero{display:block;min-height:0;max-height:none}
     .shop-hero>div:first-child{padding:25px 18px 18px}
     .shop-hero .eyebrow{font-size:9px;letter-spacing:1.7px;margin:0 0 7px}
     .shop-hero h1{font-size:34px;line-height:1.08;margin-bottom:7px}
     .shop-hero p:not(.eyebrow){font-size:11px;line-height:1.5;margin:0}
     .shop-breadcrumb{font-size:10px;margin-top:12px}
     .shop-hero-image{min-height:105px;height:105px;background-position:center 42%;background-size:cover}
     .shop-category-tabs{display:flex;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;gap:7px;padding:13px 14px 7px;margin:0}
     .shop-category-tabs::-webkit-scrollbar{display:none}
     .shop-category-tabs button,.shop-category-tabs button:first-child{height:36px;min-width:max-content;flex:0 0 auto;padding:0 13px;border-radius:18px;gap:6px;font:500 10px 'DM Sans',sans-serif}
     .shop-category-tabs button span{white-space:nowrap}
     .shop-content{padding:18px 14px 34px}
     .shop-title .eyebrow{font-size:8px;letter-spacing:1.6px;margin-bottom:5px}
     .shop-title h2{font-size:26px;line-height:1.15;margin-bottom:4px}
     .shop-title>p:last-child{font-size:10px;margin-bottom:12px}
     .mobile-filter-toggle{height:37px;border-radius:6px;font-size:11px;margin-bottom:9px}
     .shop-toolbar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;padding:0 0 11px;margin-bottom:12px;border-bottom:1px solid #eee6df}
     .shop-search{grid-column:1/-1;height:39px;padding:0 10px;border-radius:6px}
     .shop-search input{font-size:11px}
     .result-count{grid-column:1;grid-row:2;align-self:center;font-size:9px}
     .view-toggle{grid-column:2;grid-row:2}
     .view-toggle button{padding:7px 9px}
     .view-toggle button svg{width:15px;height:15px}
     .sort-control{grid-column:1/-1;grid-row:3;justify-content:flex-end;font-size:10px}
     .sort-control select{height:33px;min-width:130px;font-size:10px;padding:0 8px}
     .shop-layout{display:block}
     .shop-layout>div:first-child{display:none}
     .shop-layout>div.filters-mobile-open{display:block;margin:0 0 12px}
     .shop-filters{position:static;border-radius:8px;padding:13px}
     .filter-heading{font-size:13px}
     .filter-group{padding:11px 0}
     .filter-group h3{font-size:11px;margin-bottom:8px}
     .filter-check{font-size:10px;margin:8px 0}
     .price-inputs input{width:60px;font-size:10px}
     .filter-apply{height:36px;font-size:11px}
     .filter-clear{font-size:10px}
     .shop-products{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
     .shop-product-card{padding:5px 5px 9px;border-radius:7px}
     .shop-product-image{aspect-ratio:1/1.08;border-radius:5px}
     .shop-product-image .wish{width:28px;height:28px;right:6px;top:6px}
     .shop-product-image .wish svg{width:15px;height:15px}
     .product-tag{left:6px;top:6px;padding:4px 6px;font-size:8px}
     .shop-product-info{padding:7px 2px 0}
     .shop-product-info small{font-size:8px}
     .shop-product-info h3{font-size:11px;line-height:1.35;min-height:30px;margin:4px 0 5px}
     .shop-product-info>strong{font-size:11px}
     .shop-product-info>del{font-size:9px;margin-left:4px}
     .shop-add-cart{height:31px;margin-top:7px;border-radius:4px;font-size:9px;gap:5px}
     .shop-add-cart svg{width:13px;height:13px}
     .shop-products.list-view{grid-template-columns:1fr}
     .shop-products.list-view .shop-product-card{grid-template-columns:94px minmax(0,1fr);gap:9px}
     .shop-products.list-view .shop-product-image{aspect-ratio:1}
     .shop-products.list-view .shop-product-info h3{min-height:0}
     .shop-footer{padding:16px 14px;gap:9px;font-size:9px}
   }
   /* Refined filter controls: desktop sidebar + mobile bottom-sheet */
   .desktop-filter-wrap{min-width:0}
   .shop-filters{border:1px solid #e8ddd3;background:#fffdfb;box-shadow:0 5px 18px rgba(53,29,20,.035)}
   .filter-heading{font-size:13px;letter-spacing:.1px;padding-bottom:12px;border-bottom:1px solid #eee6df}
   .filter-heading svg{color:#8b6a57}
   .filter-group{padding:14px 0}
   .filter-group h3{font-size:11px;font-weight:650;letter-spacing:.25px;color:#49352c;margin-bottom:10px}
   .price-inputs{gap:7px}
   .price-inputs label{flex:1;gap:5px;padding:8px 7px;border:1px solid #e7ddd5;border-radius:6px;background:#fff;color:#8b6a57;font-size:10px}
   .price-inputs input{width:100%;min-width:0;font-size:11px;color:#38231b;background:transparent}
   .price-range{height:4px;cursor:pointer}
   .filter-check{display:flex;align-items:center;gap:8px;width:fit-content;max-width:100%;margin:9px 0;font-size:11px;line-height:1.35;cursor:pointer}
   .filter-check input{flex:0 0 14px;width:14px;height:14px;margin:0;accent-color:#482015}
   .filter-apply{height:37px;border-radius:5px;font-size:11px;font-weight:600;letter-spacing:.2px;cursor:pointer}
   .filter-clear{font-size:10px;cursor:pointer}
   .mobile-filter-toggle{font-weight:600;letter-spacing:.1px;cursor:pointer}
   .mobile-filter-overlay{display:none}
   @media(min-width:641px){
     .shop-layout{align-items:start}
     .shop-filters{position:sticky;top:18px}
   }
   @media(max-width:640px){
     .desktop-filter-wrap{display:none!important}
     .mobile-filter-toggle{height:40px;margin:0 0 12px;border-radius:7px;background:#482015;color:#fff;border-color:#482015}
     .mobile-filter-toggle:hover{background:#633324}
     .mobile-filter-overlay{display:flex;position:fixed;inset:0;z-index:300;background:rgba(27,17,13,.48);align-items:flex-end;justify-content:center;padding:0}
     .mobile-filter-drawer{width:100%;max-height:min(84dvh,720px);overflow:auto;overscroll-behavior:contain;background:#fffdfa;border-radius:18px 18px 0 0;padding:20px 18px calc(22px + env(safe-area-inset-bottom));box-shadow:0 -12px 40px rgba(25,15,10,.18);animation:filter-sheet-in .22s ease-out}
     .mobile-filter-drawer>header{display:flex;align-items:center;justify-content:space-between;padding:0 0 15px;margin-bottom:4px;border-bottom:1px solid #eee5dc}
     .mobile-filter-drawer .drawer-kicker{display:block;color:#987b68;font-size:8px;font-weight:600;letter-spacing:1.5px;margin-bottom:4px}
     .mobile-filter-drawer>header h2{font:400 25px 'Playfair Display',Georgia,serif;color:#482015;margin:0}
     .drawer-close{width:34px;height:34px;display:grid;place-items:center;border:1px solid #e8ddd3;border-radius:50%;background:#fff;color:#482015}
     .mobile-filter-drawer .shop-filters{border:0;box-shadow:none;background:transparent;padding:10px 0 0}
     .mobile-filter-drawer .filter-heading{display:none}
     .mobile-filter-drawer .filter-group{padding:13px 0;border-top:1px solid #eee6df}
     .mobile-filter-drawer .filter-group h3{font-size:11px;margin-bottom:9px}
     .mobile-filter-drawer .filter-check{font-size:11px;margin:10px 0}
     .mobile-filter-drawer .price-inputs label{min-height:36px}
     .mobile-filter-drawer .price-inputs input{font-size:12px}
     .mobile-filter-drawer .filter-apply{height:42px;font-size:12px}
     .mobile-filter-drawer .filter-clear{font-size:11px;margin-top:13px}
   }
   @keyframes filter-sheet-in{from{transform:translateY(28px);opacity:.7}to{transform:translateY(0);opacity:1}}
   @media(prefers-reduced-motion:reduce){.shop-product-card,.shop-product-image img,.mobile-filter-drawer{transition:none!important;animation:none!important}}

  `}</style>
 </main>
}
