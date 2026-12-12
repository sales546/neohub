import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { createCompany } from "../actions";
import CompanyFields from "../CompanyFields";
import { Notices } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default async function NewCompanyPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("crm.company.manage");
  const { centres } = await scopedCentres(supabase);
  return (
    <>
      <PageHeader title="Add client" description="Company details used on invoices. GST details decide CGST+SGST or IGST." />
      <Notices sp={sp} />
      <Card>
        <CardContent>
          <form action={createCompany} className="grid gap-4 md:grid-cols-2">
            <CompanyFields centres={centres} />
            <Button type="submit" className="justify-self-start">Add client</Button>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
