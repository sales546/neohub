import { requirePermission } from "@/lib/admin";
import { listStaff } from "@/lib/admin/staff";
import { fmtDateTime } from "@/lib/admin/time";
import PageHeader from "@/components/admin/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

/** Fields that changed between before and after, so the log reads as a diff rather than two blobs. */
function changes(before, after) {
  if (!before || !after) return Object.keys(after || before || {}).filter((k) => !["created_at", "updated_at"].includes(k)).slice(0, 6).map((k) => `${k}: ${JSON.stringify((after || before)[k])}`);
  return Object.keys(after).filter((k) => k !== "updated_at" && JSON.stringify(before[k]) !== JSON.stringify(after[k])).map((k) => `${k}: ${JSON.stringify(before[k])} → ${JSON.stringify(after[k])}`);
}

export default async function AuditPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("audit.read");
  let q = supabase.from("audit_log").select("*").order("at", { ascending: false }).limit(200);
  if (sp.entity) q = q.eq("entity", String(sp.entity));
  if (sp.id) q = q.eq("entity_id", String(sp.id));
  const [{ data }, staff] = await Promise.all([q, listStaff()]);
  const who = Object.fromEntries(staff.map((s) => [s.user_id, s.email]));
  return (
    <>
      <PageHeader title="Audit log" description="Every change to money, people, permissions and locations. Append-only: nobody can edit or delete it." />
      <form className="flex flex-wrap gap-2">
        <Input name="entity" placeholder="Table, e.g. invoices" defaultValue={sp.entity} className="w-48" />
        <Input name="id" placeholder="Record id" defaultValue={sp.id} className="w-72" />
        <Button type="submit" variant="outline">Filter</Button>
      </form>
      <Card>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>When</TableHead><TableHead>Who</TableHead><TableHead>What</TableHead><TableHead>Changes</TableHead></TableRow></TableHeader>
            <TableBody>
              {(data || []).map((r) => (
                <TableRow key={r.id} className="align-top">
                  <TableCell className="text-xs">{fmtDateTime(r.at)}</TableCell>
                  <TableCell className="text-xs">{r.actor ? who[r.actor] || r.actor.slice(0, 8) : "system"}</TableCell>
                  <TableCell><Badge variant="outline">{r.action}</Badge> <span className="text-sm">{r.entity}</span><div className="font-mono text-[10px] text-muted-foreground">{r.entity_id}</div></TableCell>
                  <TableCell className="max-w-xl whitespace-normal font-mono text-[11px]">{changes(r.before, r.after).map((c) => <div key={c} className="break-all">{c}</div>)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
