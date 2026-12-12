import Link from "next/link";
import { cn } from "@/lib/utils";

/** Server-rendered tabs: each tab is a ?tab= link, so pages stay plain server components. */
export default function TabLinks({ base, tabs, active }) {
  return (
    <nav className="flex flex-wrap gap-1 border-b" aria-label="Sections">
      {tabs.map(([key, label]) => (
        <Link
          key={key}
          href={`${base}?tab=${key}`}
          aria-current={active === key ? "page" : undefined}
          className={cn("-mb-px border-b-2 px-3 py-2 text-sm", active === key ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
