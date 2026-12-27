import Link from "next/link";
import { Plus } from "lucide-react";
import { requirePermission } from "@/lib/admin";
import AdminDataTable from "@/components/admin/AdminDataTable";
import AdminSortHeader from "@/components/admin/AdminSortHeader";
import { PAGE_SIZE, ilikeOr, parseListParams, rangeFrom } from "@/lib/admin/listParams";
import { scopedCentres } from "@/lib/admin/scope";
import { LEAD_SOURCES, LEAD_STAGES, stageLabel } from "@/lib/admin/leads";
import { fmtDateTime } from "@/lib/admin/time";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import LeadsBoard from "./LeadsBoard";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const FILTERS = [
  { name: "status", label: "Stage", options: [{ value: "all", label: "All open stages" }, ...LEAD_STAGES.map(([value, label]) => ({ value, label }))] },
  { name: "source", label: "Source", options: [{ value: "all", label: "All sources" }, ...LEAD_SOURCES.map(([value, label]) => ({ value, label }))] },
  { name: "range", label: "When", options: [{ value: "all", label: "Any time" }, { value: "7d", label: "Last 7 days" }, { value: "30d", label: "Last 30 days" }] },
];
const BOARD = [["new", "#3b5bdb"], ["contacted", "#1f9e8f"], ["tour_booked", "#7a4bc9"], ["toured", "#c99a12"], ["quote_sent", "#f08c3c"], ["won", "#2f9e44"], ["lost", "#94a3b8"]];
const OPEN = ["new", "contacted", "tour_booked", "toured", "quote_sent", "qualified"];

export default async function AdminLeadsPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase, can } = await requirePermission("crm.lead.read");
  const { ids } = await scopedCentres(supabase);
  const board = sp.view === "board";
  const params = parseListParams(sp, { defaultSort: "created_at", allowSort: ["created_at", "name", "status", "next_follow_up_at"] });
  const status = params.get("status");
  const source = params.get("source");
  const range = params.get("range");
  const current = { q: params.q, status, source, range, sort: params.sort, dir: params.dir };
  const inScope = `centre_id.is.null${ids.length ? `,centre_id.in.(${ids.join(",")})` : ""}`;

  let query = supabase.from("leads").select("*", { count: "exact" }).or(inScope);
  if (status) query = query.eq("status", status);
  else query = board ? query.neq("status", "spam") : query.in("status", OPEN);
  if (source) query = query.eq("source", source);
  const since = rangeFrom(range);
  if (since) query = query.gte("created_at", since);
  const search = ilikeOr(params.q, ["name", "phone", "email", "company"]);
  if (search) query = query.or(search);

  const from = (params.page - 1) * PAGE_SIZE;
  const [{ data: leads, count }, { data: due }] = await Promise.all([
    board
      ? query.order("created_at", { ascending: false }).limit(300)
      : query.order(params.sort, { ascending: params.dir === "asc" }).range(from, from + PAGE_SIZE - 1),
    supabase.from("leads").select("id, name, status, next_follow_up_at, assigned_to").or(inScope)
      .in("status", OPEN).lte("next_follow_up_at", new Date().toISOString()).order("next_follow_up_at").limit(20),
  ]);
  const total = count || 0;

  return (
    <>
      <PageHeader
        title="Leads"
        description="Sales pipeline from first enquiry to won or lost. Won leads become clients."
        actions={
          <>
            <Button asChild variant="outline">
              <Link href={board ? "/admin/leads" : "/admin/leads?view=board"}>{board ? "List view" : "Pipeline board"}</Link>
            </Button>
            {can("crm.lead.update") ? (
              <Button asChild>
                <Link href="/admin/leads/new">
                  <Plus /> Add lead
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      {due?.length ? (
        <Card>
          <CardHeader>
            <CardTitle>Follow-ups due ({due.length})</CardTitle>
            <CardDescription>Overdue or due now.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {due.map((l) => (
              <Button key={l.id} asChild variant="outline" size="sm">
                <Link href={`/admin/leads/${l.id}`}>
                  {l.name} · {fmtDateTime(l.next_follow_up_at)}
                </Link>
              </Button>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {board ? (
        <LeadsBoard
          canMove={can("crm.lead.update")}
          columns={BOARD.map(([id, dot]) => ({ id, label: stageLabel(id), dot }))}
          leads={(leads || []).map((l) => ({ id: l.id, name: l.name, status: l.status === "qualified" ? "new" : l.status, detail: l.company || l.phone, tour: l.tour_at ? fmtDateTime(l.tour_at) : null }))}
        />
      ) : (
        <AdminDataTable
          searchPlaceholder="Search name, phone, email, company"
          filters={FILTERS}
          total={total}
          page={params.page}
          basePath="/admin/leads"
          current={current}
          empty="No open leads. Website forms and leads you add appear here."
          filtered={Boolean(params.q || status || source || range)}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <AdminSortHeader label="Lead" column="name" currentSort={params.sort} currentDir={params.dir} basePath="/admin/leads" current={current} />
                <TableHead>Details</TableHead>
                <TableHead>Source</TableHead>
                <AdminSortHeader label="Stage" column="status" currentSort={params.sort} currentDir={params.dir} basePath="/admin/leads" current={current} />
                <AdminSortHeader label="Follow-up" column="next_follow_up_at" currentSort={params.sort} currentDir={params.dir} basePath="/admin/leads" current={current} />
              </TableRow>
            </TableHeader>
            <TableBody>
              {(leads || []).map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell>
                    <Link href={`/admin/leads/${lead.id}`} className="font-medium hover:text-primary">
                      {lead.name}
                    </Link>
                    <div className="text-xs text-muted-foreground">{lead.phone}</div>
                    {lead.email ? <div className="text-xs text-muted-foreground">{lead.email}</div> : null}
                  </TableCell>
                  <TableCell className="max-w-72 whitespace-normal">
                    <div>{lead.company || "—"}</div>
                    <div className="line-clamp-2 text-xs text-muted-foreground">{lead.subject || lead.preferred_date || "—"}</div>
                    {lead.is_spam ? <div className="text-xs text-destructive">spam: {(lead.spam_reasons || []).join(", ") || "flagged"}</div> : null}
                  </TableCell>
                  <TableCell>
                    <div className="capitalize">{(lead.source || "website").replace("_", " ")}</div>
                    <div className="text-xs text-muted-foreground">{fmtDateTime(lead.created_at)}</div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={lead.status}>{stageLabel(lead.status)}</StatusBadge>
                  </TableCell>
                  <TableCell className="text-sm">{fmtDateTime(lead.next_follow_up_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </AdminDataTable>
      )}
    </>
  );
}
