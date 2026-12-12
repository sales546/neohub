import Link from "next/link";
import { fmtDateTime } from "@/lib/admin/time";
import { requirePortal } from "@/lib/portal";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function PortalTickets() {
  const { supabase } = await requirePortal();
  const { data } = await supabase.from("tickets").select("id, number, subject, status, created_at, ticket_categories(name)").order("created_at", { ascending: false });
  return (
    <>
      <PageHeader title="Support" description="Requests to the NeoHub team. You can also email support and quote the ticket number."
        actions={<Button asChild><Link href="/portal/tickets/new">New request</Link></Button>} />
      <Card>
        <CardContent>
          {(data || []).length ? (
            <Table>
              <TableHeader><TableRow><TableHead>#</TableHead><TableHead>Subject</TableHead><TableHead>Status</TableHead><TableHead>Opened</TableHead></TableRow></TableHeader>
              <TableBody>{data.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>{t.number}</TableCell>
                  <TableCell><Link className="font-medium hover:text-primary" href={`/portal/tickets/${t.id}`}>{t.subject}</Link><div className="text-xs text-muted-foreground">{t.ticket_categories?.name}</div></TableCell>
                  <TableCell><StatusBadge status={t.status}>{t.status.replace(/_/g, " ")}</StatusBadge></TableCell>
                  <TableCell className="text-xs">{fmtDateTime(t.created_at)}</TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          ) : <p className="py-8 text-center text-sm text-muted-foreground">No requests yet.</p>}
        </CardContent>
      </Card>
    </>
  );
}
