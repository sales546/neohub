import Link from "next/link";
import { Plus } from "lucide-react";
import { requirePermission } from "@/lib/admin";
import { ilikeOr, parseListParams, PAGE_SIZE } from "@/lib/admin/listParams";
import { scopedCentres } from "@/lib/admin/scope";
import AdminDataTable from "@/components/admin/AdminDataTable";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ONBOARDING_ITEMS } from "@/lib/admin/onboarding";

const FILTERS = [{ name: "status", label: "Status", options: [{ value: "all", label: "All" }, { value: "onboarding", label: "Onboarding" }, { value: "active", label: "Active" }, { value: "exited", label: "Exited" }] }];

export default async function CompaniesPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase, can } = await requirePermission("crm.company.read");
  const { ids, byId } = await scopedCentres(supabase);
  const params = parseListParams(sp, { defaultSort: "legal_name", defaultDir: "asc", allowSort: ["legal_name"] });
  const status = params.get("status");
  let query = supabase.from("companies").select("id, legal_name, brand_name, gstin, status, centre_id, onboarding_done, billing_email", { count: "exact" })
    .or(`centre_id.is.null${ids.length ? `,centre_id.in.(${ids.join(",")})` : ""}`);
  if (status) query = query.eq("status", status);
  const search = ilikeOr(params.q, ["legal_name", "brand_name", "gstin", "billing_email"]);
  if (search) query = query.or(search);
  const from = (params.page - 1) * PAGE_SIZE;
  const { data: rows, count } = await query.order("legal_name").range(from, from + PAGE_SIZE - 1);

  return (
    <>
      <PageHeader
        title="Clients"
        description="Client companies: profile, GST details, contacts, documents, onboarding and portal access."
        actions={can("crm.company.manage") ? <Button asChild><Link href="/admin/companies/new"><Plus /> Add client</Link></Button> : null}
      />
      <AdminDataTable searchPlaceholder="Search name, GSTIN, email" filters={FILTERS} total={count || 0} page={params.page} basePath="/admin/companies"
        current={{ q: params.q, status }} empty="No clients yet. Convert a won lead or add one." filtered={Boolean(params.q || status)}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client</TableHead><TableHead>GSTIN</TableHead><TableHead>Centre</TableHead><TableHead>Onboarding</TableHead><TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(rows || []).map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <Link className="font-medium hover:text-primary" href={`/admin/companies/${c.id}`}>{c.legal_name}</Link>
                  {c.brand_name ? <div className="text-xs text-muted-foreground">{c.brand_name}</div> : null}
                </TableCell>
                <TableCell className="font-mono text-xs">{c.gstin || "—"}</TableCell>
                <TableCell>{byId[c.centre_id]?.name || "—"}</TableCell>
                <TableCell className="tabular-nums">{c.onboarding_done.length}/{ONBOARDING_ITEMS.length}</TableCell>
                <TableCell><StatusBadge status={c.status} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </AdminDataTable>
    </>
  );
}
