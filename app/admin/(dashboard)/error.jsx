"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import LoadError from "../error";
import Loading from "./loading";

/** The page that was last loaded again by itself, so a page that keeps failing is not retried forever. */
let last = { path: "", at: 0 };

/** A page may have been preloaded while the connection was down, so load it once more before saying it failed. */
export default function DashboardError({ error, unstable_retry }) {
  const pathname = usePathname();
  const [first] = useState(error);
  const [waiting, setWaiting] = useState(() => last.path !== pathname || Date.now() - last.at > 30_000);

  useEffect(() => {
    if (!waiting) return;
    last = { path: pathname, at: Date.now() };
    unstable_retry();
    const timer = setTimeout(() => setWaiting(false), 8000);
    return () => clearTimeout(timer);
    // once per failed page, not again when the retry function changes
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return waiting && error === first ? <Loading /> : <LoadError unstable_retry={unstable_retry} className="min-h-[60svh]" />;
}
