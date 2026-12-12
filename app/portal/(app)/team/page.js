import { requirePortal } from "@/lib/portal";
import { inviteMember, removeMember } from "../actions";
import { Field, Notices, PickSelect } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default async function PortalTeam({ searchParams }) {
  const sp = await searchParams;
  const { supabase, user, isAdmin } = await requirePortal();
  const { data } = await supabase.from("portal_users").select("user_id, email, name, role").order("email");
  return (
    <>
      <PageHeader title="Team" description="Colleagues who can use this portal. Admins can invite, remove and upload documents." />
      <Notices sp={sp} />
      <Card>
        <CardContent className="grid gap-2 pt-6 text-sm">
          {(data || []).map((m) => (
            <div key={m.user_id} className="flex items-center justify-between">
              <span>{m.name || m.email} <span className="text-muted-foreground">{m.name ? m.email : ""}</span> {m.role === "admin" ? <Badge variant="outline">admin</Badge> : null}</span>
              {isAdmin && m.user_id !== user.id ? <form action={removeMember}><input type="hidden" name="user_id" value={m.user_id} /><Button type="submit" size="sm" variant="ghost" className="text-destructive">Remove</Button></form> : null}
            </div>
          ))}
        </CardContent>
      </Card>
      {isAdmin ? (
        <Card>
          <CardHeader><CardTitle>Invite a colleague</CardTitle></CardHeader>
          <CardContent>
            <form action={inviteMember} className="grid gap-3 md:grid-cols-4">
              <Field id="name" label="Name"><Input id="name" name="name" /></Field>
              <Field id="email" label="Email"><Input id="email" name="email" type="email" required /></Field>
              <Field id="role" label="Access"><PickSelect id="role" name="role" options={[["member", "Member"], ["admin", "Admin"]]} /></Field>
              <Button type="submit" className="self-end">Send invite</Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
