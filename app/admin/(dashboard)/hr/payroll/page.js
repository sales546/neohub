import { requirePermission } from "@/lib/admin";
import { payrollRows } from "@/lib/admin/payrollRun";
import { thisMonthIST } from "@/lib/admin/time";
import { inr } from "@/lib/billing";
import PageHeader from "@/components/admin/PageHeader";
import { Stat, StatGrid } from "@/components/admin/FormBits";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function PayrollPage({ searchParams }) {
  const sp = await searchParams;
  const month = /^\d{4}-\d{2}$/.test(sp.month || "") ? sp.month : thisMonthIST();
  const { supabase } = await requirePermission("hr.read");
  const rows = await payrollRows(supabase, month);
  return (
    <>
      <PageHeader title="Payroll" description="Monthly pay less loss-of-pay days (unpaid leave, plus rostered days with no check-in and no leave). Vendor staff are paid by their vendor."
        actions={<Button asChild variant="outline"><a href={`/admin/hr/payroll/export?month=${month}`}>Download CSV</a></Button>} />
      <form className="flex gap-2"><Input type="month" name="month" defaultValue={month} className="w-44" aria-label="Month" /><Button type="submit" variant="outline">Show</Button></form>
      <StatGrid>
        <Stat label="Employees" value={rows.length} />
        <Stat label="Gross" value={inr(rows.reduce((s, r) => s + r.salary, 0))} />
        <Stat label="Payable" value={inr(rows.reduce((s, r) => s + r.payable, 0))} />
        <Stat label="Missing salary" value={rows.filter((r) => !r.salary).length} />
      </StatGrid>
      <Card>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Employee</TableHead><TableHead className="text-right">Salary</TableHead><TableHead className="text-right">Unpaid leave</TableHead><TableHead className="text-right">Absent</TableHead><TableHead className="text-right">LOP days</TableHead><TableHead className="text-right">Payable</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.name}<div className="text-xs text-muted-foreground">{r.job_title}</div></TableCell>
                  <TableCell className="text-right">{r.salary ? inr(r.salary) : <span className="text-destructive">not set</span>}</TableCell>
                  <TableCell className="text-right">{r.unpaid || "—"}</TableCell>
                  <TableCell className="text-right">{r.absent || "—"}</TableCell>
                  <TableCell className="text-right">{r.lop || "—"}</TableCell>
                  <TableCell className="text-right font-medium">{inr(r.payable)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
