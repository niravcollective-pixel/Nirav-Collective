"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin + "/auth/callback?next=/account/reset-password",
      });
      if (error) throw error;
      setMessage("If an account exists for that email, a password reset link will be sent. Please check your inbox.");
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Unable to send reset email."); }
    finally { setBusy(false); }
  }
  return <main className="account-page"><Link href="/" className="account-logo">NIRAV<small>Wear your worth</small></Link><section>
    <p className="eyebrow">ACCOUNT RECOVERY</p><h1>Forgot password?</h1><p>Enter the email address linked to your NIRAV account. We’ll send you a secure reset link.</p>
    <form onSubmit={submit}><label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required placeholder="you@example.com"/></label>
      {error && <div className="admin-error" role="alert">{error}</div>}{message && <div className="admin-saved" role="status">{message}</div>}
      <button className="button button-dark" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button></form>
    <Link className="customer-text-link" href="/account">← Back to sign in</Link>
  </section></main>;
}
