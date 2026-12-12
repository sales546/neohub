"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState(sp.get("error") === "unauthorized" ? "You're signed in with an account that isn't linked to a NeoHub client. Sign in with your client login below." : "");
  const [busy, setBusy] = useState(false);

  async function signIn(e) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) { setMsg(error.message); setBusy(false); return; }
    const next = sp.get("next");
    router.replace(next?.startsWith("/portal") ? next : "/portal");
    router.refresh();
  }
  async function reset() {
    if (!email) return setMsg("Enter your email first.");
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${location.origin}/portal/welcome` });
    setMsg(error ? error.message : "Check your inbox for a link to set a new password.");
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/40 p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <img src="/assets/logo_67f6779b.png" alt="NeoHub" width={120} height={28} className="mb-2 h-7 w-auto" />
          <CardTitle className="text-xl">Client portal</CardTitle>
          <CardDescription>Invoices, support tickets, room bookings and documents.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={signIn}>
            {msg ? <Alert><AlertDescription>{msg}</AlertDescription></Alert> : null}
            <div className="grid gap-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
            <div className="grid gap-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
            <Button type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
            <Button type="button" variant="link" onClick={reset}>Forgot password?</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PortalLogin() {
  return <Suspense><LoginForm /></Suspense>;
}
