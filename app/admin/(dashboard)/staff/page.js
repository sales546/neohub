import { requirePermission } from "@/lib/admin";
import { ROLES, roleLabel } from "@/lib/admin/roles";
import { loadLocations } from "@/lib/admin/scope";
import { addScope, inviteStaff, removeScope, removeStaff, setRole } from "./actions";
import { Field, Notices, PickSelect } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/rich-table";
import Link from "next/link";
import { ConfirmSubmit } from "@/components/ui/form-fields";
import { SubmitButton } from "@/components/ui/form-fields";

export default async function StaffPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase, user } = await requirePermission("staff.manage");
  const [{ data: staff }, { data: scopes }, { cities, centres }] = await Promise.all([
    supabase.from("admin_users").select("user_id, email, role, created_at").order("email"),
    supabase.from("staff_scopes").select("id, user_id, city_id, centre_id"),
    loadLocations(supabase),
  ]);
  const name = Object.fromEntries([...cities.map((c) => [c.id, `${c.name} (city)`]), ...centres.map((c) => [c.id, c.name])]);
  const targets = [...cities.map((c) => [`city:${c.id}`, `All of ${c.name}`]), ...centres.map((c) => [`centre:${c.id}`, c.name])];

  return (
    <>
      <PageHeader title="Staff & access" description="Who can sign in to the admin, what their role allows and which cities or centres they see."
        actions={<Button asChild variant="outline"><Link href="/admin/staff/roles">Role permissions</Link></Button>} />
      <Notices sp={sp} />
      <Card>
        <CardHeader><CardTitle>Invite staff</CardTitle><CardDescription>They get an email to set a password. Owners see everything; everyone else needs at least one city or centre.</CardDescription></CardHeader>
        <CardContent>
          <form action={inviteStaff} className="grid gap-3 sm:grid-cols-[1fr_220px_auto]">
            <Field id="email" label="Email"><Input id="email" name="email" type="email" required /></Field>
            <Field id="role" label="Role"><PickSelect id="role" name="role" options={ROLES.filter(([k]) => k !== "admin")} defaultValue="front_desk" /></Field>
            <SubmitButton className="self-end">Invite</SubmitButton>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Staff</TableHead><TableHead>Role</TableHead><TableHead>Sees</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {(staff || []).map((s) => {
                const own = (scopes || []).filter((x) => x.user_id === s.user_id);
                const owner = ["owner", "admin"].includes(s.role);
                const self = s.user_id === user.id;
                return (
                  <TableRow key={s.user_id} className="align-top">
                    <TableCell className="font-medium">{s.email}{self ? <Badge variant="outline" className="ml-2">you</Badge> : null}</TableCell>
                    <TableCell text={roleLabel(s.role)}>
                      {self ? roleLabel(s.role) : (
                        <form action={setRole} className="flex gap-2"><input type="hidden" name="user_id" value={s.user_id} />
                          <PickSelect id={`r-${s.user_id}`} name="role" options={ROLES} defaultValue={s.role} size="sm" label="Role" />
                          <SubmitButton size="sm" variant="outline">Save</SubmitButton></form>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      {owner ? "Everything" : (
                        <div className="grid gap-2">
                          <div className="flex flex-wrap gap-1">
                            {own.length ? own.map((x) => (
                              <form key={x.id} action={removeScope}><input type="hidden" name="id" value={x.id} />
                                <Badge variant="secondary" className="gap-1">{name[x.city_id || x.centre_id]}<button type="submit" aria-label="Remove" className="ml-1">×</button></Badge></form>
                            )) : <span className="text-xs text-destructive">No access yet</span>}
                          </div>
                          <form action={addScope} className="flex gap-2"><input type="hidden" name="user_id" value={s.user_id} />
                            <PickSelect id={`s-${s.user_id}`} name="target" options={targets} size="sm" label="Add city or centre" />
                            <SubmitButton size="sm" variant="outline">Add</SubmitButton></form>
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {self ? null : <form action={removeStaff}><input type="hidden" name="user_id" value={s.user_id} /><ConfirmSubmit size="sm" variant="ghost" className="text-destructive" title={`Remove ${s.email}?`} description="They can no longer sign in to the admin." confirmLabel="Remove">Remove</ConfirmSubmit></form>}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
