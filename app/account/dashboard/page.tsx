"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Profile = { full_name: string | null; phone: string | null; address_line1: string | null; address_line2: string | null; city: string | null; state: string | null; postal_code: string | null; country: string | null };
type Order = { id: string; order_number: string; status: string; payment_status: string; total_amount: number; currency: string; items: unknown; created_at: string };

export default function CustomerDashboardPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<Profile>({full_name:"",phone:"",address_line1:"",address_line2:"",city:"",state:"",postal_code:"",country:"India"});
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const supabase = createClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (!active) return;
      if (userError || !user) { router.replace("/account"); return; }
      setEmail(user.email || "");
      const { data: profileData, error: profileError } = await supabase.from("profiles").select("full_name,phone,address_line1,address_line2,city,state,postal_code,country").eq("id", user.id).maybeSingle();
      if (profileError) setError(profileError.message);
      else if (profileData) setProfile(profileData as Profile);
      const { data: orderData, error: orderError } = await supabase.from("orders").select("id,order_number,status,payment_status,total_amount,currency,items,created_at").eq("user_id", user.id).order("created_at", {ascending:false}).limit(30);
      if (!active) return;
      if (orderError) setError(current => current || orderError.message);
      else setOrders((orderData || []) as Order[]);
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [router]);

  async function saveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace("/account"); return; }
      const { error } = await supabase.from("profiles").upsert({ id:user.id, ...profile, updated_at:new Date().toISOString() });
      if (error) throw error;
      setNotice("Your profile has been saved.");
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Unable to save profile."); }
    finally { setSaving(false); }
  }

  async function signOut() {
    const { error } = await createClient().auth.signOut();
    if (error) setError(error.message); else router.replace("/account");
  }

  if (loading) return <main className="admin-loading">Loading your NIRAV account…</main>;
  return <main className="customer-dashboard">
    <header className="customer-dashboard-header"><Link href="/" className="account-logo">NIRAV<small>Wear your worth</small></Link><nav><Link href="/products">Continue shopping</Link><button onClick={signOut}>Sign out</button></nav></header>
    <div className="customer-dashboard-inner">
      <p className="eyebrow">YOUR NIRAV ACCOUNT</p><h1>My account</h1><p className="customer-muted">Welcome back, {profile.full_name || email}.</p>
      {error && <div className="admin-error" role="alert">{error}</div>}
      <div className="customer-dashboard-grid">
        <section className="customer-panel"><h2>Personal details</h2><p className="customer-muted">{email}</p>
          <form onSubmit={saveProfile} className="customer-profile-form">
            <label>Full name<input value={profile.full_name || ""} onChange={e=>setProfile({...profile,full_name:e.target.value})} maxLength={100}/></label>
            <label>Mobile number<input value={profile.phone || ""} onChange={e=>setProfile({...profile,phone:e.target.value})} autoComplete="tel" maxLength={25}/></label>
            <label>Address line 1<input value={profile.address_line1 || ""} onChange={e=>setProfile({...profile,address_line1:e.target.value})} autoComplete="address-line1"/></label>
            <label>Address line 2<input value={profile.address_line2 || ""} onChange={e=>setProfile({...profile,address_line2:e.target.value})} autoComplete="address-line2"/></label>
            <div className="customer-form-row"><label>City<input value={profile.city || ""} onChange={e=>setProfile({...profile,city:e.target.value})}/></label><label>State<input value={profile.state || ""} onChange={e=>setProfile({...profile,state:e.target.value})}/></label></div>
            <div className="customer-form-row"><label>PIN code<input value={profile.postal_code || ""} onChange={e=>setProfile({...profile,postal_code:e.target.value})} autoComplete="postal-code"/></label><label>Country<input value={profile.country || ""} onChange={e=>setProfile({...profile,country:e.target.value})}/></label></div>
            {notice && <div className="admin-saved" role="status">{notice}</div>}
            <button className="button button-dark" disabled={saving}>{saving ? "Saving…" : "Save details"}</button>
          </form>
          <Link className="customer-text-link" href="/account/forgot-password">Change or reset password</Link>
        </section>
        <section className="customer-panel"><h2>My orders</h2><p className="customer-muted">Your recent NIRAV purchases will appear here.</p>
          {orders.length === 0 ? <div className="customer-empty"><p>You haven’t placed any orders yet.</p><Link className="button button-dark" href="/products">Explore jewellery</Link></div> :
            <div className="customer-orders">{orders.map(order=><article key={order.id}><div><strong>#{order.order_number}</strong><small>{new Date(order.created_at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</small></div><div><span className="customer-status">{order.status}</span><small>Payment: {order.payment_status}</small></div><strong>{new Intl.NumberFormat("en-IN",{style:"currency",currency:order.currency || "INR"}).format(Number(order.total_amount || 0))}</strong></article>)}</div>}
        </section>
      </div>
    </div>
  </main>;
}
