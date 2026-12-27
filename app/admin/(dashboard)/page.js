import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { formatAdminDate } from "@/lib/admin/formatDate";
import { stageLabel } from "@/lib/admin/leads";
import { fmtDateTime, todayISTDate } from "@/lib/admin/time";
import { addDays, balanceOf } from "@/lib/billing";
import { loadGrowthSnapshot } from "@/lib/seo/growth";
import { RUPEES } from "@/components/admin/FormBits";
import OverviewBoard from "@/components/admin/OverviewBoard";
import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";

const istDay = (iso) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** Leads per week for the seven weeks up to today; each bar is named after its first day. */
function weekBars(leads, today) {
  const starts = Array.from({ length: 7 }, (_, i) => addDays(today, (i - 6) * 7 - 6));
  const counts = starts.map((day) => leads.filter((lead) => istDay(lead.created_at) >= day && istDay(lead.created_at) < addDays(day, 7)).length);
  const most = Math.max(1, ...counts);
  return starts.map((day, i) => {
    const name = new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short" });
    // an empty week is a low hatched bar, so the row keeps its shape
    return { d: name, full: `Week from ${name}`, v: counts[i] ? Math.round(25 + (75 * counts[i]) / most) : 18, tip: `${counts[i]} lead${counts[i] === 1 ? "" : "s"}`, tone: !counts[i] ? "plan" : counts[i] === most ? "dark" : "mid" };
  });
}

export default async function AdminHomePage() {
  const { supabase, can } = await requireAdmin();
  const seeLeads = can("crm.lead.read");
  const seeSeo = can("content.seo.manage");
  const none = { count: 0, data: [] };
  const today = todayISTDate();
  const leads = () => supabase.from("leads").select("*", { count: "exact", head: true }).eq("is_spam", false);

  // Each panel loads only for staff allowed to see it; the SEO loader would otherwise 404.
  // RLS already limits the rows to the staff member's centres.
  const [{ count: fresh }, { count: won }, { count: lost }, { count: total }, { data: week }, { data: recent }, growth, { data: contracts }, { data: unpaid }, { count: openTickets }] = await Promise.all([
    seeLeads ? leads().eq("status", "new") : none,
    seeLeads ? leads().eq("status", "won") : none,
    seeLeads ? leads().eq("status", "lost") : none,
    seeLeads ? leads() : none,
    seeLeads ? supabase.from("leads").select("created_at").eq("is_spam", false).gte("created_at", `${addDays(today, -48)}T00:00:00+05:30`).limit(1000) : none,
    seeLeads ? supabase.from("leads").select("id, name, phone, type, status, created_at, company").eq("is_spam", false).order("created_at", { ascending: false }).limit(5) : none,
    seeSeo ? loadGrowthSnapshot(supabase) : null,
    can("contracts.read") ? supabase.from("contracts").select("monthly_rate, ends_on").in("status", ["active", "notice"]) : none,
    can("billing.read") ? supabase.from("invoices").select("due_date, total, amount_paid, tds_amount, credited_amount").eq("kind", "tax").in("status", ["issued", "partially_paid"]).lt("due_date", today) : none,
    can("tickets.read") ? supabase.from("tickets").select("*", { count: "exact", head: true }).not("status", "in", "(resolved,closed)") : none,
  ]);
  const renewals = (contracts || []).filter((c) => c.ends_on && c.ends_on <= addDays(today, 60)).length;
  const money = { format: RUPEES, locale: "en-IN" };
  const { health, move } = growth || {};

  const stats = [
    can("contracts.read") && { title: "Monthly revenue", value: (contracts || []).reduce((t, c) => t + Number(c.monthly_rate), 0), ...money, note: `${renewals} renewal(s) in 60 days`, href: "/admin/contracts" },
    can("billing.read") && { title: "Overdue", value: (unpaid || []).reduce((t, i) => t + balanceOf(i), 0), ...money, note: `${(unpaid || []).length} invoice(s) past due`, href: "/admin/billing" },
    can("tickets.read") && { title: "Open tickets", value: openTickets || 0, note: "Across your centres", href: "/admin/tickets" },
    seeLeads && { title: "New leads", value: fresh || 0, note: `Needs a call · ${total || 0} in inbox`, href: "/admin/leads" },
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
      <OverviewBoard
        stats={stats}
        bars={seeLeads ? weekBars(week || [], today) : null}
        move={
          !seeSeo
            ? null
            : move
              ? {
                  title: move.title,
                  reason: move.reason,
                  actions: [
                    { href: move.writeHref, label: move.writeHref.includes("/blogs/new") ? "Write draft" : "Open" },
                    { href: move.kitHref, label: "Campaign kit" },
                    move.fixHref && { href: move.fixHref, label: move.fixLabel || "Fix issue" },
                  ].filter(Boolean),
                }
              : { title: "All clear", reason: "No urgent SEO gaps. Keep leads moving and publish the next Gomti Nagar post when you have proof to add.", actions: [{ href: "/admin/growth", label: "Open growth" }] }
        }
        links={[
          seeLeads && { href: "/admin/leads", icon: "leads", title: "Review leads", text: "Tours and contact messages" },
          { href: "/admin/locations", icon: "locations", title: "Locations", text: "Cities, centres and inventory" },
          can("content.blog.manage") && { href: "/admin/blogs", icon: "blogs", title: "Edit blogs", text: "SEO posts for Lucknow search" },
          seeSeo && { href: "/admin/growth", icon: "growth", title: "SEO & keywords", text: "Content gaps, campaign kits" },
        ].filter(Boolean)}
        seo={health ? { score: health.score, drafts: health.drafts, missingMeta: health.missingMeta, last: health.lastPublishedAt ? `Last publish ${formatAdminDate(health.lastPublishedAt)}` : "No published posts" } : null}
        recent={seeLeads ? (recent || []).map((lead) => ({ id: lead.id, name: lead.name, status: lead.status, stage: stageLabel(lead.status), detail: lead.company || lead.phone, when: fmtDateTime(lead.created_at) })) : null}
        pipeline={seeLeads ? [won || 0, Math.max(0, (total || 0) - (won || 0) - (lost || 0) - (fresh || 0)), fresh || 0] : null}
      />
    </>
  );
}
