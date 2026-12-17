import Link from "next/link";

const items = [
  ["Solitaire Pendant", "₹890", "photo-1599643478518-a784e5dc4c8f"],
  ["Eternity Ring", "₹1,250", "photo-1605100804763-247f67b3557e"],
  ["Tennis Bracelet", "₹1,890", "photo-1611652022419-a9419f74343d"],
  ["Halo Earrings", "₹1,150", "photo-1535632066927-ab7c9ab60908"],
  ["Golden Hoops", "₹990", "photo-1611591437281-460bfbe1220a"],
  ["Everyday Chain", "₹1,090", "photo-1617038220319-276d3cfab638"],
];
export default function ProductsPage() {
  return <main style={{background:"#fffdfa",minHeight:"100vh",color:"#321b15"}}>
    <header style={{padding:"22px 6%",borderBottom:"1px solid #eee4dc",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <Link href="/" style={{fontFamily:"Georgia,serif",fontSize:32,letterSpacing:-2}}>NIRAV</Link>
      <Link href="/" style={{fontSize:13}}>← Back to home</Link>
    </header>
    <section style={{padding:"42px 6%"}}>
      <p style={{letterSpacing:2,fontSize:10,color:"#987b60"}}>THE NIRAV EDIT</p>
      <h1 style={{fontFamily:"Georgia,serif",fontWeight:400,fontSize:38,margin:"8px 0"}}>All Jewellery</h1>
      <p style={{color:"#76665d",fontSize:14}}>Discover pieces made for every day, every moment, every you.</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:22,marginTop:30}}>
        {items.map(([name,price,img])=><article key={name}>
          <img src={`https://images.unsplash.com/${img}?auto=format&fit=crop&w=650&q=85`} alt={name} style={{width:"100%",aspectRatio:"4/5",objectFit:"cover",borderRadius:5,background:"#f4eee8"}}/>
          <h2 style={{fontFamily:"Georgia,serif",fontWeight:400,fontSize:17,margin:"12px 0 5px"}}>{name}</h2>
          <strong style={{fontSize:14}}>{price}</strong>
        </article>)}
      </div>
    </section>
  </main>;
}