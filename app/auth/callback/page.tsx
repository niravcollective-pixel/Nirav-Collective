"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Confirming your email…");
  useEffect(() => {
    let alive = true;
    async function confirm() {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      const nextParam = params.get("next") || "/account/dashboard";
      const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/account/dashboard";
      try {
        const supabase = createClient();
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else {
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) throw new Error("This confirmation link is invalid or has expired. Please request a new one.");
        }
        if (alive) router.replace(next);
      } catch (err: unknown) {
        if (alive) setMessage(err instanceof Error ? err.message : "Unable to confirm this link.");
      }
    }
    confirm();
    return () => { alive = false; };
  }, [router]);
  return <main className="account-page"><LinkBrand/><section><p className="eyebrow">NIRAV ACCOUNT</p><h1>One moment</h1><p>{message}</p><a className="customer-text-link" href="/account">Return to sign in</a></section></main>;
}
function LinkBrand() { return <a href="/" className="account-logo">NIRAV<small>Wear your worth</small></a>; }
