import { requireAdmin } from "@/lib/admin";
import { fmtDate } from "@/lib/admin/time";
import { decideLeave } from "../actions";
import { Notices } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/rich-table";
import { notFound } from "next/navigation";
import { SubmitButton } from "@/components/ui/form-fields";

export default async function LeavePage({ searchParams }) {
  const sp = await searchParams;
  const { supabase, can } = await requireAdmin();
  if (!can("leave.approve") && !can("hr.read")) notFound();
  // RLS limits rows to the approver's centres (or everything for HR).
  const { data } = await supabase.from("leave_requests").select("*, employees(name), leave_types(name, is_paid)").order("created_at", { ascending: false }).limit(300);
  const pending = (data || []).filter((l) => l.status === "pending");
  const Row = ({ l, decide }) => (
    <TableRow>
      <TableCell className="font-medium">{l.employees?.name}</TableCell>
      <TableCell>{l.leave_types?.name}{l.leave_types?.is_paid ? "" : " (unpaid)"}</TableCell>
      <TableCell sort={l.starts_on}>{fmtDate(l.starts_on)}{l.ends_on !== l.starts_on ? ` – ${fmtDate(l.ends_on)}` : ""}</TableCell>
      <TableCell>{Number(l.days)}</TableCell>
      <TableCell className="max-w-64 whitespace-normal text-sm">{l.reason || "—"}</TableCell>
      <TableCell className="text-right">
        {decide ? (
          <div className="flex justify-end gap-2">
            {["approved", "rejected"].map((s) => (
              <form key={s} action={decideLeave}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value={s} />
                <SubmitButton size="sm" variant={s === "approved" ? "default" : "outline"}>{s === "approved" ? "Approve" : "Reject"}</SubmitButton></form>
            ))}
          </div>
        ) : <StatusBadge status={l.status}>{l.status}</StatusBadge>}
      </TableCell>
    </TableRow>
  );
  const head = <TableHeader><TableRow><TableHead>Employee</TableHead><TableHead>Type</TableHead><TableHead>Dates</TableHead><TableHead>Days</TableHead><TableHead>Reason</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>;
  return (
    <>
      <PageHeader title="Leave" description="Requests waiting on you, then the history." />
      <Notices sp={sp} />
      <Card>
        <CardHeader><CardTitle>Waiting for a decision ({pending.length})</CardTitle></CardHeader>
        <CardContent>{pending.length ? <Table>{head}<TableBody>{pending.map((l) => <Row key={l.id} l={l} decide />)}</TableBody></Table> : <p className="text-sm text-muted-foreground">Nothing pending.</p>}</CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>History</CardTitle></CardHeader>
        <CardContent><Table>{head}<TableBody>{(data || []).filter((l) => l.status !== "pending").map((l) => <Row key={l.id} l={l} />)}</TableBody></Table></CardContent>
      </Card>
    </>
  );
}
