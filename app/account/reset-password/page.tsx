"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    createClient().auth.getSession().then(({ data, error }) => {
      if (error || !data.session) setError("This reset link is invalid or expired. Request a new password reset link.");
      setReady(true);
    });
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setMessage("");
    if (password.length < 8) { setError("Use at least 8 characters for your new password."); return; }
    if (password !== confirm) { setError("The passwords do not match."); return; }
    setBusy(true);
    try {
      const { error } = await createClient().auth.updateUser({ password });
      if (error) throw error;
      setMessage("Your password has been updated. You can now sign in with your new password.");
      setTimeout(() => router.replace("/account"), 1400);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Unable to update password."); }
    finally { setBusy(false); }
  }
  return <main className="account-page"><Link href="/" className="account-logo">NIRAV<small>Wear your worth</small></Link><section>
    <p className="eyebrow">ACCOUNT SECURITY</p><h1>Choose a new password</h1><p>Enter and confirm your new password below.</p>
    {!ready ? <p>Checking reset link…</p> : <form onSubmit={submit}>
      <label>New password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} autoComplete="new-password" required/></label>
      <label>Confirm password<input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} minLength={8} autoComplete="new-password" required/></label>
      {error && <div className="admin-error" role="alert">{error}</div>}{message && <div className="admin-saved" role="status">{message}</div>}
      <button className="button button-dark" disabled={busy || !!message}>{busy ? "Updating…" : "Update password"}</button>
    </form>}
    <Link className="customer-text-link" href="/account">Back to sign in</Link>
  </section></main>;
}
