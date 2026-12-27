"use client";

import { useSyncExternalStore } from "react";
import { ThemeToggle as Toggle } from "@/components/ui/dashboard-shell";

// The "dark" class on <html> is the source of truth; the script in app/admin/layout.js sets it before paint.
function watch(onChange) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

export default function ThemeToggle() {
  const dark = useSyncExternalStore(watch, () => document.documentElement.classList.contains("dark"), () => false);

  function change(next) {
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("nh-theme", next ? "dark" : "light");
    } catch {
      // private mode: the choice just won't persist
    }
  }

  return <Toggle dark={dark} onChange={change} />;
}
