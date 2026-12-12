import Link from "next/link";
import { creditsLeft } from "@/lib/admin/bookings";
import { fmtDate, fmtDateTime, thisMonthIST, todayISTDate } from "@/lib/admin/time";
import { balanceOf, inr } from "@/lib/billing";
import { requirePortal } from "@/lib/portal";
import { Stat, StatGrid } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function PortalHome() {
  const { supabase, company, member } = await requirePortal();
  const [{ data: invoices }, { data: tickets }, credits, { data: news }, { data: contract }] = await Promise.all([
    supabase.from("invoices").select("id, number, due_date, total, amount_paid, tds_amount, credited_amount, status").in("status", ["issued", "partially_paid"]).order("due_date"),
    supabase.from("tickets").select("id, number, subject, status").not("status", "in", "(resolved,closed)").order("created_at", { ascending: false }),
    creditsLeft(supabase, company.id, thisMonthIST()),
    supabase.from("announcements").select("id, title, body, published_at").order("published_at", { ascending: false }).limit(3),
    supabase.from("contracts").select("plan, seats, ends_on").in("status", ["active", "notice"]).order("starts_on").limit(1).maybeSingle(),
  ]);
  const due = (invoices || []).reduce((s, i) => s + balanceOf(i), 0);
  const today = todayISTDate();
  return (
    <>
      <PageHeader title={`Welcome${member.name ? `, ${member.name.split(" ")[0]}` : ""}`} description={`${company.legal_name} · ${company.centres?.name || "NeoHub"}`} />
      <StatGrid>
        <Stat label="Amount due" value={inr(due)} hint={(invoices || []).some((i) => i.due_date < today) ? "Some invoices are overdue" : undefined} />
        <Stat label="Open requests" value={(tickets || []).length} />
        <Stat label="Room credits left" value={`${credits.left} h`} hint={`of ${credits.allowance} h this month`} />
        <Stat label="Plan" value={contract ? `${contract.seats} × ${contract.plan.replace("_", " ")}` : "—"} hint={contract?.ends_on ? `Ends ${fmtDate(contract.ends_on)}` : undefined} />
      </StatGrid>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>To pay</CardTitle></CardHeader>
          <CardContent className="grid gap-2 text-sm">
            {(invoices || []).length ? invoices.map((i) => <Link key={i.id} href={`/portal/invoices/${i.id}`} className="flex justify-between hover:text-primary"><span>{i.number} · due {fmtDate(i.due_date)}</span><span>{inr(balanceOf(i))}</span></Link>) : <p className="text-muted-foreground">Nothing due. Thank you!</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Open requests</CardTitle></CardHeader>
          <CardContent className="grid gap-2 text-sm">
            {(tickets || []).length ? tickets.map((t) => <Link key={t.id} href={`/portal/tickets/${t.id}`} className="flex justify-between hover:text-primary"><span>#{t.number} {t.subject}</span><span className="capitalize">{t.status.replace(/_/g, " ")}</span></Link>) : <p className="text-muted-foreground">None. <Link className="text-primary" href="/portal/tickets/new">Raise a request</Link></p>}
          </CardContent>
        </Card>
        {(news || []).length ? (
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>From NeoHub</CardTitle></CardHeader>
            <CardContent className="grid gap-3 text-sm">{news.map((n) => <div key={n.id}><p className="font-medium">{n.title} <span className="text-xs font-normal text-muted-foreground">{fmtDateTime(n.published_at)}</span></p><p className="whitespace-pre-wrap">{n.body}</p></div>)}</CardContent>
          </Card>
        ) : null}
      </div>
    </>
  );
}
