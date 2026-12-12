import { requireAdmin } from "@/lib/admin";
import Mfa from "./Mfa";
import PageHeader from "@/components/admin/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function SecurityPage() {
  const { user } = await requireAdmin();
  return (
    <>
      <PageHeader title="Security" description={`Signed in as ${user.email}.`} />
      <Card className="max-w-xl">
        <CardHeader><CardTitle>Two-factor sign-in</CardTitle><CardDescription>Strongly recommended for owners and finance: a code from your phone on top of the password.</CardDescription></CardHeader>
        <CardContent><Mfa /></CardContent>
      </Card>
    </>
  );
}
