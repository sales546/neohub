"use client";

import { useState } from "react";
import Link from "next/link";
import { Seg } from "@/components/ui/dashboard-blocks";

/** Each tab is a ?tab= link. The pill moves on the click; the list below dims until its rows are here. */
export default function TabLinks({ base, tabs, active }) {
  const [shown, setShown] = useState({ active, picked: active });
  if (shown.active !== active) setShown({ active, picked: active });
  return (
    <div data-pending={shown.picked !== active}>
      <Seg id="tabs" label="Sections" linkAs={Link} options={tabs.map(([id, label]) => ({ id, label, href: `${base}?tab=${id}` }))} value={shown.picked} onChange={(picked) => setShown({ active, picked })} />
    </div>
  );
}
