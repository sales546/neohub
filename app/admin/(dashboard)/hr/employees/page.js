import Link from "next/link";
import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { fmtDate } from "@/lib/admin/time";
import { createEmployee } from "../actions";
import EmployeeFields from "../EmployeeFields";
import { Notices } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/rich-table";
import { SubmitButton } from "@/components/ui/form-fields";

export default async function EmployeesPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase, can } = await requirePermission("hr.read");
  const { centres, byId } = await scopedCentres(supabase);
  const [{ data: people }, { data: vendors }] = await Promise.all([
    supabase.from("employees").select("*, vendors(name)").order("status").order("name"),
    supabase.from("vendors").select("id, name").order("name"),
  ]);
  return (
    <>
      <PageHeader title="Employees" description="Everyone who works at NeoHub, on payroll or through a vendor." />
      <Notices sp={sp} />
      <Card>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Centre</TableHead><TableHead>Joined</TableHead><TableHead>Login</TableHead></TableRow></TableHeader>
            <TableBody>
              {(people || []).map((p) => (
                <TableRow key={p.id} className={p.status === "exited" ? "text-muted-foreground" : ""}>
                  <TableCell><Link className="font-medium hover:text-primary" href={`/admin/hr/employees/${p.id}`}>{p.name}</Link>{p.status === "exited" ? <Badge variant="outline" className="ml-2">exited</Badge> : null}</TableCell>
                  <TableCell>{p.job_title || "—"}{p.vendors ? <div className="text-xs text-muted-foreground">via {p.vendors.name}</div> : null}</TableCell>
                  <TableCell>{byId[p.centre_id]?.name || "Head office"}</TableCell>
                  <TableCell>{fmtDate(p.joined_on)}</TableCell>
                  <TableCell>{p.user_id ? "Linked" : "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {can("hr.manage") ? (
        <Card>
          <CardHeader><CardTitle>Add employee</CardTitle></CardHeader>
          <CardContent>
            <form action={createEmployee} className="grid gap-3 md:grid-cols-4">
              <EmployeeFields centres={centres} people={people || []} vendors={vendors || []} />
              <SubmitButton className="md:col-span-4 md:justify-self-start">Add</SubmitButton>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
