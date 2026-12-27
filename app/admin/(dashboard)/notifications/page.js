import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { fmtDateTime } from "@/lib/admin/time";
import { markAllRead } from "./actions";
import PageHeader from "@/components/admin/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/form-fields";

export default async function NotificationsPage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(200);
  const unread = (data || []).filter((n) => !n.read_at).length;
  return (
    <>
      <PageHeader title="Notifications" description="Alerts from tickets, billing, renewals, leads and checklists."
        actions={unread ? <form action={markAllRead}><SubmitButton variant="outline">Mark all read ({unread})</SubmitButton></form> : null} />
      <Card>
        <CardContent className="divide-y">
          {(data || []).length ? data.map((n) => (
            <div key={n.id} className={`flex items-start justify-between gap-4 py-3 ${n.read_at ? "text-muted-foreground" : ""}`}>
              <div>
                <p className={n.read_at ? "" : "font-medium"}>{n.link ? <Link className="hover:text-primary" href={n.link}>{n.title}</Link> : n.title}</p>
                {n.body ? <p className="text-sm">{n.body}</p> : null}
              </div>
              <span className="shrink-0 text-xs">{fmtDateTime(n.created_at)}</span>
            </div>
          )) : <p className="py-8 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>}
        </CardContent>
      </Card>
    </>
  );
}
