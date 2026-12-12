"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** TOTP two-factor enrolment with Supabase Auth MFA. */
export default function Mfa() {
  const [factors, setFactors] = useState(null);
  const [enrol, setEnrol] = useState(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const supabase = createClient();

  const load = async () => setFactors((await supabase.auth.mfa.listFactors()).data?.totp || []);
  useEffect(() => {
    createClient().auth.mfa.listFactors().then(({ data }) => setFactors(data?.totp || []));
  }, []);

  async function start() {
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp" });
    if (error) return setMsg(error.message);
    setEnrol(data);
  }
  async function verify(e) {
    e.preventDefault();
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: enrol.id, code });
    if (error) return setMsg(error.message);
    setEnrol(null); setCode(""); setMsg("Two-factor sign-in is on."); load();
  }
  async function remove(id) {
    const { error } = await supabase.auth.mfa.unenroll({ factorId: id });
    setMsg(error ? error.message : "Removed."); load();
  }

  if (!factors) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const verified = factors.filter((f) => f.status === "verified");
  return (
    <div className="grid gap-4">
      {verified.map((f) => (
        <div key={f.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
          <span>Authenticator app · added {new Date(f.created_at).toLocaleDateString("en-IN")}</span>
          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => remove(f.id)}>Remove</Button>
        </div>
      ))}
      {enrol ? (
        <form onSubmit={verify} className="grid gap-3">
          <p className="text-sm">Scan this with Google Authenticator, 1Password or Authy, then enter the 6-digit code.</p>
          <img src={enrol.totp.qr_code} alt="QR code for your authenticator app" className="size-44 rounded bg-white p-2" />
          <p className="font-mono text-xs break-all text-muted-foreground">{enrol.totp.secret}</p>
          <div className="flex gap-2"><Input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={6} aria-label="6-digit code" className="w-32" /><Button type="submit">Verify</Button></div>
        </form>
      ) : !verified.length ? <Button onClick={start} className="justify-self-start">Turn on two-factor sign-in</Button> : null}
      {msg ? <p className="text-sm" role="status">{msg}</p> : null}
    </div>
  );
}
