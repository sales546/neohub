import Link from "next/link";
import { requirePortal } from "@/lib/portal";
import { signOut } from "./actions";
import { Button } from "@/components/ui/button";

const NAV = [["/portal", "Home"], ["/portal/invoices", "Invoices"], ["/portal/tickets", "Support"], ["/portal/bookings", "Rooms"], ["/portal/visitors", "Visitors"], ["/portal/community", "Community"], ["/portal/documents", "Documents"], ["/portal/team", "Team"]];

export default async function PortalLayout({ children }) {
  const { company, member } = await requirePortal();
  return (
    <div className="min-h-svh bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/portal" className="flex items-center gap-2"><img src="/assets/logo_67f6779b.png" alt="NeoHub" width={96} height={22} className="h-6 w-auto" /></Link>
          <nav className="flex flex-wrap gap-1 text-sm" aria-label="Portal">
            {NAV.map(([href, label]) => <Link key={href} href={href} className="rounded-md px-2 py-1 hover:bg-muted">{label}</Link>)}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-muted-foreground">{company.legal_name} · {member.email}</span>
            <form action={signOut}><Button type="submit" size="sm" variant="outline">Sign out</Button></form>
          </div>
        </div>
      </header>
      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6">{children}</main>
    </div>
  );
}
