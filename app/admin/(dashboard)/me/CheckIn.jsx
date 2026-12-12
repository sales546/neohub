"use client";

import { useState } from "react";
import { checkIn } from "../hr/actions";
import { Button } from "@/components/ui/button";

/** Reads the phone's location, then submits the check-in. Without location the server decides whether it's allowed. */
export default function CheckIn() {
  const [busy, setBusy] = useState(false);
  function go() {
    setBusy(true);
    const send = (lat, lng) => {
      const fd = new FormData();
      if (lat != null) { fd.set("lat", String(lat)); fd.set("lng", String(lng)); }
      checkIn(fd).finally(() => setBusy(false));
    };
    if (!navigator.geolocation) return send();
    navigator.geolocation.getCurrentPosition((p) => send(p.coords.latitude, p.coords.longitude), () => send(), { enableHighAccuracy: true, timeout: 10000 });
  }
  return <Button onClick={go} disabled={busy} size="lg">{busy ? "Checking in…" : "Check in"}</Button>;
}
