"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { ADMIN_JUMP_ITEMS, allowed } from "@/components/admin/adminNav";

export default function AdminCommandMenu({ permissions = [] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function go(item) {
    setOpen(false);
    if (item.external) window.open(item.href, "_blank", "noreferrer");
    else router.push(item.href);
  }

  return (
    <>
      <Button
        variant="outline"
        className="size-11 justify-center border-0 bg-card text-muted-foreground shadow-none sm:h-12 sm:w-72 sm:justify-start sm:px-4"
        onClick={() => setOpen(true)}
        aria-label="Jump to"
      >
        <Search />
        <span className="hidden sm:inline">Jump to…</span>
        <kbd className="ml-auto hidden rounded border bg-muted px-1.5 font-mono text-[10px] sm:inline">⌘K</kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen} title="Jump to" description="Go to any admin page">
        <CommandInput placeholder="Leads, locations, blogs, new post…" />
        <CommandList>
          <CommandEmpty>No matches.</CommandEmpty>
          <CommandGroup heading="Pages">
            {allowed(ADMIN_JUMP_ITEMS, permissions).map((item) => (
              <CommandItem key={item.href} value={`${item.label} ${item.hint}`} onSelect={() => go(item)}>
                <span className="font-medium">{item.label}</span>
                <span className="text-muted-foreground">{item.hint}</span>
                {item.external ? <ExternalLink className="ml-auto" /> : null}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
