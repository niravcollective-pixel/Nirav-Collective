"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AccountPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(""); setMessage("");
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    const fullName = String(form.get("full_name") || "").trim();
    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email, password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: window.location.origin + "/auth/callback?next=/account/dashboard",
          },
        });
        if (authError) throw authError;
        if (data.session) router.push("/account/dashboard");
        else setMessage("Your account has been created. Check your email to confirm your address, then sign in.");
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        router.push("/account/dashboard");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to continue. Please try again.");
    } finally { setBusy(false); }
  }

  return <main className="account-page customer-auth-page">
    <Link href="/" className="account-logo">NIRAV<small>Wear your worth</small></Link>
    <section>
      <p className="eyebrow">WELCOME TO NIRAV</p>
      <h1>{mode === "login" ? "Sign in" : "Create account"}</h1>
      <p>Sign in or create an account to keep your shopping details and orders together.</p>
      <form onSubmit={submit}>
        {mode === "signup" && <label>Full name<input name="full_name" type="text" autoComplete="name" placeholder="Your name" required maxLength={100}/></label>}
        <label>Email address<input name="email" type="email" required autoComplete="email" placeholder="you@example.com"/></label>
        <label>Password<input name="password" type="password" minLength={8} required autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="At least 8 characters"/></label>
        {error && <div className="admin-error" role="alert">{error}</div>}
        {message && <div className="admin-saved" role="status">{message}</div>}
        <button className="button button-dark" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
      </form>
      {mode === "login" && <Link className="customer-text-link" href="/account/forgot-password">Forgot password?</Link>}
      <button className="account-switch" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); setMessage(""); }}>
        {mode === "login" ? "New to NIRAV? Create an account" : "Already registered? Sign in"}
      </button>
    </section>
    <Link href="/" className="back-link">← Continue shopping</Link>
  </main>;
}
