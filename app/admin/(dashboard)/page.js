import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { Building2, FileText, Inbox, Plus, TrendingUp } from "lucide-react";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import TodaysMoveCard from "@/components/admin/TodaysMoveCard";
import { loadGrowthSnapshot } from "@/lib/seo/growth";
import { formatAdminDate } from "@/lib/admin/formatDate";
import { addDays, balanceOf, inr } from "@/lib/billing";
import { todayISTDate } from "@/lib/admin/time";

export default async function AdminHomePage() {
  const { supabase, can } = await requireAdmin();
  const seeLeads = can("crm.lead.read");
  const seeSeo = can("content.seo.manage");
  const none = { count: 0, data: [] };

  // Each panel loads only for staff allowed to see it; the SEO loader would otherwise 404.
  const [{ count: newLeads }, { count: totalLeads }, growth, { data: recent }] = await Promise.all([
    seeLeads ? supabase.from("leads").select("*", { count: "exact", head: true }).eq("status", "new").eq("is_spam", false) : none,
    seeLeads ? supabase.from("leads").select("*", { count: "exact", head: true }).eq("is_spam", false) : none,
    seeSeo ? loadGrowthSnapshot(supabase) : null,
    seeLeads
      ? supabase
          .from("leads")
          .select("id, name, phone, type, status, created_at, company")
          .eq("is_spam", false)
          .order("created_at", { ascending: false })
          .limit(8)
      : none,
  ]);

  // Operations panels: RLS already limits each to the staff member's centres.
  const today = todayISTDate();
  const [{ data: contracts }, { data: unpaid }, { count: openTickets }] = await Promise.all([
    can("contracts.read") ? supabase.from("contracts").select("monthly_rate, ends_on").in("status", ["active", "notice"]) : none,
    can("billing.read") ? supabase.from("invoices").select("due_date, total, amount_paid, tds_amount, credited_amount").eq("kind", "tax").in("status", ["issued", "partially_paid"]).lt("due_date", today) : none,
    can("tickets.read") ? supabase.from("tickets").select("*", { count: "exact", head: true }).not("status", "in", "(resolved,closed)") : none,
  ]);
  const renewals = (contracts || []).filter((c) => c.ends_on && c.ends_on <= addDays(today, 60)).length;

  const health = growth?.health;
  const move = growth?.move;

  const stats = [
    can("contracts.read") && { label: "MRR", value: inr((contracts || []).reduce((t, c) => t + Number(c.monthly_rate), 0)), hint: `${renewals} renewal(s) in 60 days` },
    can("billing.read") && { label: "Overdue", value: inr((unpaid || []).reduce((t, i) => t + balanceOf(i), 0)), hint: `${(unpaid || []).length} invoice(s) past due` },
    can("tickets.read") && { label: "Open tickets", value: openTickets || 0, hint: "Across your centres" },
    seeLeads && { label: "New leads", value: newLeads || 0, hint: `Needs a call · ${totalLeads || 0} in inbox`, accent: true },
    health && { label: "Drafts waiting", value: health.drafts, hint: "Unpublished posts" },
    health && { label: "Missing meta", value: health.missingMeta, hint: "Published posts to fix" },
    health && {
      label: "SEO health",
      value: health.score,
      hint: health.lastPublishedAt ? `Last publish ${formatAdminDate(health.lastPublishedAt)}` : "No published posts",
    },
  ].filter(Boolean);
  const shortcuts = [
    seeLeads && { href: "/admin/leads", icon: Inbox, title: "Review leads", text: "Update status for tours and contact messages." },
    { href: "/admin/locations", icon: Building2, title: "Locations", text: "Cities, centres and bookable inventory." },
    can("content.blog.manage") && { href: "/admin/blogs", icon: FileText, title: "Edit blogs", text: "Publish SEO posts for Gomti Nagar & Lucknow search." },
    seeSeo && { href: "/admin/growth", icon: TrendingUp, title: "SEO & keywords", text: "Health score, content gaps, IndexNow, campaign kits." },
  ].filter(Boolean);

  return (
    <>
      <PageHeader
        title="Overview"
        description="Triage enquiries, then ship the next Gomti Nagar post or campaign kit."
        actions={
          <>
            {can("content.blog.manage") ? (
              <Button asChild>
                <Link href="/admin/blogs/new">
                  <Plus /> New blog
                </Link>
              </Button>
            ) : null}
            {seeLeads ? (
              <Button asChild variant="outline">
                <Link href="/admin/leads">View leads</Link>
              </Button>
            ) : null}
          </>
        }
      />

      {stats.length ? (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className={stat.accent ? "border-primary/30" : undefined}>
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className={`text-3xl tabular-nums ${stat.accent ? "text-primary" : ""}`}>{stat.value}</CardTitle>
            </CardHeader>
            <CardFooter className="text-sm text-muted-foreground">{stat.hint}</CardFooter>
          </Card>
        ))}
      </div>
      ) : null}

      {seeSeo ? <TodaysMoveCard move={move} /> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {shortcuts.map((item) => (
          <Link key={item.href} href={item.href} className="group">
            <Card className="h-full transition-colors group-hover:border-primary/40">
              <CardHeader>
                <item.icon className="size-5 text-primary" />
                <CardTitle className="text-base">{item.title}</CardTitle>
                <CardDescription>{item.text}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>

      {seeLeads ? (
      <Card>
        <CardHeader>
          <CardTitle>Recent leads</CardTitle>
          <CardAction>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/leads">All leads</Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {!recent?.length ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No leads yet. Tour and contact forms will appear here.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recent.map((lead) => (
                  <TableRow key={lead.id}>
                    <TableCell>
                      <div className="font-medium">{lead.name}</div>
                      {lead.company ? <div className="text-xs text-muted-foreground">{lead.company}</div> : null}
                    </TableCell>
                    <TableCell>{lead.phone}</TableCell>
                    <TableCell className="capitalize">{lead.type}</TableCell>
                    <TableCell>
                      <StatusBadge status={lead.status} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatAdminDate(lead.created_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      ) : null}
    </>
  );
}
