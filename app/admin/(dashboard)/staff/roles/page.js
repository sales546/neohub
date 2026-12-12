import { requirePermission } from "@/lib/admin";
import { ROLES } from "@/lib/admin/roles";
import { toggleGrant } from "../actions";
import { Notices } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const EDITABLE = ROLES.filter(([k]) => !["owner", "admin"].includes(k));

export default async function RolesPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("staff.manage");
  const [{ data: perms }, { data: grants }] = await Promise.all([
    supabase.from("permissions").select("key, description").order("key"),
    supabase.from("role_permissions").select("role, permission"),
  ]);
  const has = new Set((grants || []).map((g) => `${g.role}|${g.permission}`));
  return (
    <>
      <PageHeader title="Role permissions" description="What each role may do. Owners always have everything. Changes apply on the next page load." />
      <Notices sp={sp} />
      <Card>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Permission</TableHead>{EDITABLE.map(([k, l]) => <TableHead key={k} className="text-center text-xs">{l}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {(perms || []).map((p) => (
                <TableRow key={p.key}>
                  <TableCell className="whitespace-normal"><div className="font-mono text-xs">{p.key}</div><div className="text-xs text-muted-foreground">{p.description}</div></TableCell>
                  {EDITABLE.map(([role]) => {
                    const on = has.has(`${role}|${p.key}`);
                    return (
                      <TableCell key={role} className="text-center">
                        <form action={toggleGrant}>
                          <input type="hidden" name="role" value={role} /><input type="hidden" name="permission" value={p.key} /><input type="hidden" name="on" value={on ? "0" : "1"} />
                          <button type="submit" aria-label={`${on ? "Revoke" : "Grant"} ${p.key} for ${role}`} className={`size-5 rounded border ${on ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}>{on ? "✓" : ""}</button>
                        </form>
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
