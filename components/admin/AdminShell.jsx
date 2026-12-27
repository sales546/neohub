"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ExternalLink, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ADMIN_NAV_GROUPS, allowed, currentNavHref } from "@/components/admin/adminNav";
import AdminCommandMenu from "@/components/admin/AdminCommandMenu";
import ScopeSwitcher from "@/components/admin/ScopeSwitcher";
import ThemeToggle from "@/components/admin/ThemeToggle";
import NotificationBell from "@/components/ui/notification-bell";
import { markAllRead } from "@/app/admin/(dashboard)/notifications/actions";
import StackedPulseToasts, { toast } from "@/components/ui/stacked-pulse-toasts";
import DashboardShell, { UserChip } from "@/components/ui/dashboard-shell";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ROLE_LABELS = { // keep in step with lib/admin/roles.js

  admin: "Owner",
  owner: "Owner",
  editor: "Content editor",
  city_manager: "City manager",
  centre_manager: "Centre manager",
  finance: "Finance",
  sales: "Sales",
  front_desk: "Front desk",
  facility: "Facility",
  hr: "HR",
};

/** Menu links load their whole page ahead of the click; Next does it while the browser is free and again after a save. */
const MenuLink = (props) => <Link prefetch {...props} />;

/** Loads a page in full as soon as someone points at, touches or tabs to its link, so the click opens it at once. */
function useEagerLinks(router) {
  useEffect(() => {
    const load = (event) => {
      const link = event.target instanceof Element ? event.target.closest('a[href^="/admin"]') : null;
      if (!link || link.target || link.hasAttribute("download") || /\/(download|export|print)\b/.test(link.pathname)) return;
      router.prefetch(link.pathname + link.search, { kind: "full" });
    };
    const events = ["pointerover", "touchstart", "focusin"];
    events.forEach((name) => document.addEventListener(name, load, { passive: true }));
    return () => events.forEach((name) => document.removeEventListener(name, load));
  }, [router]);
}

/** Shows ?notice= from a save as a toast, then takes it out of the address so it is not shown again. */
function useNoticeToast() {
  const notice = useSearchParams().get("notice");
  useEffect(() => {
    if (!notice) return;
    toast.success(notice.slice(0, 300));
    const url = new URL(window.location.href);
    url.searchParams.delete("notice");
    window.history.replaceState(null, "", url);
  }, [notice]);
}

export default function AdminShell({ email, role, permissions = [], scope, cities, centres, notes = [], children }) {
  const pathname = usePathname();
  const router = useRouter();
  useEagerLinks(router);
  useNoticeToast();
  const [signingOut, setSigningOut] = useState(false);

  const groups = ADMIN_NAV_GROUPS.map((group) => ({
    ...group,
    items: allowed(group.items, permissions).map(({ href, label, icon }) => ({ id: href, href, label, icon })),
  })).filter((group) => group.items.length);

  async function signOut() {
    setSigningOut(true);
    try {
      await createClient().auth.signOut();
      router.replace("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <DashboardShell
      name="NeoHub"
      brand={<ScopeSwitcher scope={scope} cities={cities} centres={centres} />}
      groups={groups}
      active={currentNavHref(pathname)}
      linkAs={MenuLink}
      search={<AdminCommandMenu permissions={permissions} />}
      actions={
        <>
          <ThemeToggle />
          <NotificationBell
            linkAs={Link}
            onRead={() => markAllRead().catch(() => toast.error("Could not mark them read. Try again."))}
            notes={notes.map(({ title, body, ...note }) => ({
              ...note,
              text: (
                <>
                  <b className="font-semibold text-foreground">{title}</b> {body}
                </>
              ),
            }))}
            footer={
              <Link href="/admin/notifications" className="fy-focus mt-2 block rounded-md p-2 text-center text-[13.5px] font-semibold text-[var(--fy-text)] hover:underline">
                See all
              </Link>
            }
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <UserChip name={ROLE_LABELS[role] || "Staff"} detail={email} aria-label={`Account menu for ${email}`} className="flex" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="min-w-56" align="end">
              <DropdownMenuLabel className="truncate text-xs font-normal text-muted-foreground">{email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <a href="/" target="_blank" rel="noreferrer">
                  <ExternalLink /> View website
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={signOut} disabled={signingOut}>
                <LogOut /> {signingOut ? "Signing out…" : "Log out"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      }
    >
      {/* a new key per page starts its entrance again */}
      <div key={pathname} className="fy-page flex flex-1 flex-col gap-5 sm:gap-6">{children}</div>
      <StackedPulseToasts />
    </DashboardShell>
  );
}
