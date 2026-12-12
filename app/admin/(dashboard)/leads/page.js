import { requirePermission } from "@/lib/admin";
import { updateLeadStatus } from "./actions";
import AdminDataTable from "@/components/admin/AdminDataTable";
import AdminSortHeader from "@/components/admin/AdminSortHeader";
import { PAGE_SIZE, ilikeOr, parseListParams, rangeFrom } from "@/lib/admin/listParams";
import { formatAdminDate } from "@/lib/admin/formatDate";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const LEAD_STATUSES = ["new", "contacted", "qualified", "closed", "spam"];

const FILTERS = [
  {
    name: "status",
    label: "Status",
    options: [
      { value: "all", label: "All statuses" },
      { value: "new", label: "New" },
      { value: "contacted", label: "Contacted" },
      { value: "qualified", label: "Qualified" },
      { value: "closed", label: "Closed" },
      { value: "spam", label: "Spam" },
    ],
  },
  {
    name: "type",
    label: "Type",
    options: [
      { value: "all", label: "All types" },
      { value: "tour", label: "Tour" },
      { value: "contact", label: "Contact" },
    ],
  },
  {
    name: "range",
    label: "When",
    options: [
      { value: "all", label: "Any time" },
      { value: "7d", label: "Last 7 days" },
      { value: "30d", label: "Last 30 days" },
    ],
  },
];

export default async function AdminLeadsPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("crm.lead.read");
  const params = parseListParams(sp, {
    defaultSort: "created_at",
    allowSort: ["created_at", "name", "status"],
  });
  const status = params.get("status");
  const type = params.get("type");
  const range = params.get("range");
  const current = {
    q: params.q,
    status,
    type,
    range,
    sort: params.sort,
    dir: params.dir,
  };

  let query = supabase.from("leads").select("*", { count: "exact" });
  if (status === "spam") {
    query = query.eq("status", "spam");
  } else {
    query = query.eq("is_spam", false);
    if (status) query = query.eq("status", status);
  }
  if (type) query = query.eq("type", type);
  const since = rangeFrom(range);
  if (since) query = query.gte("created_at", since);
  const search = ilikeOr(params.q, ["name", "phone", "email", "company"]);
  if (search) query = query.or(search);

  const from = (params.page - 1) * PAGE_SIZE;
  const { data: leads, count } = await query
    .order(params.sort, { ascending: params.dir === "asc" })
    .range(from, from + PAGE_SIZE - 1);

  const total = count || 0;
  const filtered = Boolean(params.q || status || type || range);

  return (
    <>
      <PageHeader
        title="Leads"
        description="Tour bookings and contact messages. Spam is hidden unless you filter for it."
      />

      <AdminDataTable
        searchPlaceholder="Search name, phone, email, company"
        filters={FILTERS}
        total={total}
        page={params.page}
        basePath="/admin/leads"
        current={current}
        empty="No leads yet. Tour and contact forms will appear here."
        filtered={filtered}
      >
        <Table>
          <TableHeader>
            <TableRow>
              <AdminSortHeader label="Lead" column="name" currentSort={params.sort} currentDir={params.dir} basePath="/admin/leads" current={current} />
              <TableHead>Details</TableHead>
              <TableHead>Source</TableHead>
              <AdminSortHeader label="Status" column="status" currentSort={params.sort} currentDir={params.dir} basePath="/admin/leads" current={current} />
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(leads || []).map((lead) => (
              <TableRow key={lead.id}>
                <TableCell>
                  <div className="font-medium">{lead.name}</div>
                  <div className="text-xs text-muted-foreground">{lead.phone}</div>
                  {lead.email ? <div className="text-xs text-muted-foreground">{lead.email}</div> : null}
                </TableCell>
                <TableCell className="max-w-72 whitespace-normal">
                  <div>{lead.company || "—"}</div>
                  <div className="line-clamp-2 text-xs text-muted-foreground">{lead.subject || lead.preferred_date || "—"}</div>
                  {lead.is_spam ? (
                    <div className="text-xs text-destructive">spam: {(lead.spam_reasons || []).join(", ") || "flagged"}</div>
                  ) : null}
                </TableCell>
                <TableCell>
                  <div className="capitalize">{lead.type}</div>
                  <div className="text-xs text-muted-foreground">{lead.source_path || "—"}</div>
                  <div className="text-xs text-muted-foreground">{formatAdminDate(lead.created_at)}</div>
                </TableCell>
                <TableCell>
                  <StatusBadge status={lead.status} />
                </TableCell>
                <TableCell>
                  <form action={updateLeadStatus} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={lead.id} />
                    <Select name="status" defaultValue={lead.status}>
                      <SelectTrigger size="sm" className="w-32" aria-label="New status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LEAD_STATUSES.map((value) => (
                          <SelectItem key={value} value={value} className="capitalize">
                            {value}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="submit" variant="outline" size="sm">
                      Save
                    </Button>
                  </form>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </AdminDataTable>
    </>
  );
}
