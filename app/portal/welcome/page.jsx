"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Landing page for invite and password-reset emails: picks up the session from the link, then sets a password. */
export default function Welcome() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const supabase = createClient();
    const hash = new URLSearchParams(location.hash.slice(1));
    const code = new URLSearchParams(location.search).get("code");
    const done = ({ error }) => (error ? setMsg("This link has expired. Ask NeoHub to resend your invite, or use “Forgot password”.") : setReady(true));
    if (hash.get("access_token")) supabase.auth.setSession({ access_token: hash.get("access_token"), refresh_token: hash.get("refresh_token") || "" }).then(done);
    else if (code) supabase.auth.exchangeCodeForSession(code).then(done);
    else supabase.auth.getUser().then(({ data }) => done({ error: data.user ? null : true }));
  }, []);

  async function save(e) {
    e.preventDefault();
    if (password.length < 10) return setMsg("Use at least 10 characters.");
    const { error } = await createClient().auth.updateUser({ password });
    if (error) return setMsg(error.message);
    router.replace("/portal");
    router.refresh();
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/40 p-6">
      <Card className="w-full max-w-sm">
        <CardHeader><CardTitle className="text-xl">Welcome to NeoHub</CardTitle><CardDescription>Set a password for your client portal.</CardDescription></CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={save}>
            {msg ? <Alert><AlertDescription>{msg}</AlertDescription></Alert> : null}
            <div className="grid gap-2"><Label htmlFor="pw">New password</Label><Input id="pw" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={!ready} /></div>
            <Button type="submit" disabled={!ready}>Save and continue</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
