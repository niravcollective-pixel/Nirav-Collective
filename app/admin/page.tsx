import Link from "next/link";

export default function AdminPage() {
  return <main style={{minHeight:"100vh",background:"#f7f4f1",color:"#2d1a14",fontFamily:"Arial,sans-serif"}}>
    <header style={{background:"#482015",color:"white",padding:"20px 5%",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <strong style={{fontFamily:"Georgia,serif",fontSize:26}}>NIRAV <span style={{fontSize:12,fontFamily:"Arial",fontWeight:400}}>ADMIN</span></strong>
      <Link href="/" style={{fontSize:13,color:"white"}}>View storefront ↗</Link>
    </header>
    <section style={{padding:"38px 5%",maxWidth:1100,margin:"auto"}}>
      <p style={{fontSize:11,letterSpacing:2,color:"#987b60"}}>STORE MANAGEMENT</p>
      <h1 style={{fontFamily:"Georgia,serif",fontWeight:400,fontSize:36,margin:"8px 0"}}>Admin dashboard</h1>
      <p style={{color:"#75665e",fontSize:14}}>The management workspace is being prepared. Connect Supabase before enabling product, customer and order data.</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:16,marginTop:28}}>
        {["Products","Orders","Customers","Categories"].map((label)=><div key={label} style={{background:"white",padding:22,border:"1px solid #eadfd7",borderRadius:8}}>
          <p style={{fontSize:12,color:"#806e63",margin:0}}>{label}</p><strong style={{display:"block",fontFamily:"Georgia,serif",fontSize:26,fontWeight:400,marginTop:10}}>—</strong><small style={{color:"#95867d"}}>Awaiting database connection</small>
        </div>)}
      </div>
      <div style={{background:"#fff",border:"1px solid #eadfd7",borderRadius:8,padding:22,marginTop:22}}>
        <h2 style={{fontFamily:"Georgia,serif",fontWeight:400,fontSize:21,marginTop:0}}>Next setup steps</h2>
        <ol style={{color:"#65574f",fontSize:14,lineHeight:2}}>
          <li>Connect Supabase project and configure environment variables.</li>
          <li>Create secure admin authentication and role policies.</li>
          <li>Build product create, edit, delete and image upload workflows.</li>
          <li>Add order and customer management.</li>
        </ol>
      </div>
    </section>
  </main>;
}