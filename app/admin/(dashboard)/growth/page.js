import Link from "next/link";
import { requirePermission } from "@/lib/admin";
import AdminCopyButton from "@/components/admin/AdminCopyButton";
import AdminDataTable from "@/components/admin/AdminDataTable";
import CampaignKitPanel from "@/components/admin/CampaignKitPanel";
import TodaysMoveCard from "@/components/admin/TodaysMoveCard";
import { parseListParams } from "@/lib/admin/listParams";
import { formatAdminDate } from "@/lib/admin/formatDate";
import { buildCampaignKit } from "@/lib/seo/campaignKit";
import { loadGrowthSnapshot } from "@/lib/seo/growth";
import { kitHref, writeBlogHref } from "@/lib/seo/keywordPlaybook";
import { pingIndexNow, refreshSearchData } from "./actions";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SubmitButton } from "@/components/ui/form-fields";

const FILTERS = [
  {
    name: "coverage",
    label: "Coverage",
    options: [
      { value: "all", label: "All keywords" },
      { value: "gap", label: "Gaps" },
      { value: "draft", label: "Drafts" },
      { value: "covered", label: "Covered" },
    ],
  },
  {
    name: "intent",
    label: "Intent",
    options: [
      { value: "all", label: "All intents" },
      { value: "tour", label: "Tour" },
      { value: "commercial", label: "Commercial" },
      { value: "informational", label: "Informational" },
    ],
  },
];

function notice(sp) {
  if (sp.ping === "ok") return "IndexNow accepted the URL ping.";
  if (sp.ping === "fail") return "IndexNow ping did not succeed. Try again in a few minutes.";
  if (sp.search === "refreshed") return "Search Console snapshot refreshed.";
  return null;
}

export default async function AdminGrowthPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("content.seo.manage");
  const params = parseListParams(sp);
  const coverage = params.get("coverage");
  const intent = params.get("intent");
  const kitKey = params.get("kit");
  const { health, playbook, move, search } = await loadGrowthSnapshot(supabase);
  const message = notice({ ping: params.get("ping"), search: params.get("search") });

  const filteredRows = playbook.filter((row) => {
    if (coverage && row.coverage !== coverage) return false;
    if (intent && row.intent !== intent) return false;
    if (
      params.q &&
      !`${row.keyword} ${row.suggestedTitle}`.toLowerCase().includes(params.q.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const pageSize = 25;
  const page = params.page;
  const total = filteredRows.length;
  const slice = filteredRows.slice((page - 1) * pageSize, page * pageSize);
  const current = { q: params.q, coverage, intent, kit: kitKey };
  const kitRow = kitKey ? playbook.find((row) => row.keyword === kitKey.toLowerCase()) : null;
  const kit = kitKey ? buildCampaignKit({ keyword: kitKey, title: kitRow?.suggestedTitle }) : null;

  const worst = health.issues[0];
  const topGap = playbook.find((row) => row.coverage !== "covered");
  const whyNote = topGap
    ? [
        `Query: ${topGap.keyword}`,
        topGap.reason,
        "Name Cyber Heights, Bhavya, and Experion. End with +91 70004 81286 and /contact.",
      ].join("\n")
    : "Keep publishing Gomti Nagar proof: rates, floor names, and a tour CTA.";

  return (
    <>
      <PageHeader
        title="SEO & keywords"
        description="First-party health plus a Lucknow coworking playbook. Live rankings appear after Search Console is connected."
        actions={
          <>
            <form action={pingIndexNow}>
              <SubmitButton >Ping IndexNow</SubmitButton>
            </form>
            {search.configured ? (
              <form action={refreshSearchData}>
                <SubmitButton variant="outline">
                  Refresh search data
                </SubmitButton>
              </form>
            ) : null}
          </>
        }
      />

      {message ? (
        <Alert>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}

      <TodaysMoveCard move={move} />

      {kit ? <CampaignKitPanel kit={kit} /> : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_2fr]">
        <Card className="border-primary/30">
          <CardHeader>
            <CardDescription>Health score</CardDescription>
            <CardTitle className="text-3xl tabular-nums text-primary">{health.score}</CardTitle>
          </CardHeader>
          <CardFooter className="text-sm text-muted-foreground">
            {health.issues.length} {health.issues.length === 1 ? "issue" : "issues"} · {health.published} live posts
          </CardFooter>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Keyword gaps</CardDescription>
            <CardTitle className="text-3xl tabular-nums">{playbook.filter((row) => row.coverage === "gap").length}</CardTitle>
          </CardHeader>
          <CardFooter className="text-sm text-muted-foreground">No published post yet</CardFooter>
        </Card>
        <Card className="md:col-span-2 xl:col-span-1">
          {search.configured && search.totals ? (
            <>
              <CardHeader>
                <CardDescription>Search Console · 28 days</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  ["Clicks", Math.round(search.totals.clicks)],
                  ["Impressions", Math.round(search.totals.impressions)],
                  ["CTR", `${(search.totals.ctr * 100).toFixed(1)}%`],
                  ["Avg position", search.totals.position.toFixed(1)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <div className="text-xs text-muted-foreground">{label}</div>
                    <div className="text-xl font-semibold tabular-nums">{value}</div>
                  </div>
                ))}
              </CardContent>
              <CardFooter className="text-xs text-muted-foreground">
                {search.fetchedAt ? `Fetched ${formatAdminDate(search.fetchedAt)}` : ""}
                {search.stale ? " · cached / stale" : ""}
                {search.error ? ` · ${search.error}` : ""}
              </CardFooter>
            </>
          ) : (
            <CardHeader>
              <CardDescription>Search Console</CardDescription>
              <CardTitle className="text-base">Live search data appears after Search Console is connected.</CardTitle>
              <CardDescription>
                Add <code>GSC_PROPERTY</code> and <code>GSC_SERVICE_ACCOUNT_JSON</code>, then invite the service account on the
                neohubspaces.in property. Until then, use health issues and keyword gaps below.
              </CardDescription>
            </CardHeader>
          )}
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Fix the worst issue</CardTitle>
            <CardDescription>{worst ? `${worst.title} — ${worst.detail}` : "No blocking SEO issues."}</CardDescription>
          </CardHeader>
          {worst ? (
            <CardFooter>
              <Button asChild variant="outline" size="sm">
                <Link href={worst.href}>Open post</Link>
              </Button>
            </CardFooter>
          ) : null}
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Ship the highest gap</CardTitle>
            <CardDescription>{topGap ? topGap.reason : "Playbook is covered."}</CardDescription>
          </CardHeader>
          {topGap ? (
            <CardFooter>
              <Button asChild variant="outline" size="sm" className="h-auto whitespace-normal py-1.5 text-left">
                <Link href={writeBlogHref(topGap)}>Write “{topGap.suggestedTitle}”</Link>
              </Button>
            </CardFooter>
          ) : null}
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Why this ranks locally</CardTitle>
            <CardDescription>Three lines you can paste into a brief or Slack.</CardDescription>
          </CardHeader>
          <CardFooter>
            <AdminCopyButton text={whyNote} label="Copy note" />
          </CardFooter>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>SEO issues</CardTitle>
          <CardDescription>{health.issues.length} to review</CardDescription>
        </CardHeader>
        <CardContent>
          {!health.issues.length ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No on-page issues on published or draft posts.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Severity</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Detail</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {health.issues.slice(0, 12).map((issue) => (
                  <TableRow key={issue.id}>
                    <TableCell>
                      <StatusBadge status={issue.severity} />
                    </TableCell>
                    <TableCell className="font-medium">{issue.title}</TableCell>
                    <TableCell className="max-w-md whitespace-normal text-muted-foreground">{issue.detail}</TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link href={issue.href}>Fix</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <PageHeader
        as="h2"
        title="Keyword playbook"
        description="Covered vs gap against NeoHub landings and focus keywords. Write a post or open a campaign kit."
      />

      <AdminDataTable
        searchPlaceholder="Search keywords"
        filters={FILTERS}
        total={total}
        page={page}
        pageSize={pageSize}
        basePath="/admin/growth"
        current={current}
        empty="No keywords in the playbook."
        filtered={Boolean(params.q || coverage || intent)}
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Keyword</TableHead>
              <TableHead>Intent</TableHead>
              <TableHead>Coverage</TableHead>
              <TableHead>Search</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {slice.map((row) => (
              <TableRow key={row.keyword}>
                <TableCell className="max-w-sm whitespace-normal">
                  <div className="font-medium">{row.keyword}</div>
                  <div className="text-xs text-muted-foreground">{row.reason}</div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="capitalize">
                    {row.intent}
                  </Badge>
                </TableCell>
                <TableCell>
                  <StatusBadge status={row.coverage} />
                  {row.landingHref ? (
                    <div className="mt-1 text-xs">
                      <a className="text-primary underline-offset-4 hover:underline" href={row.landingHref} target="_blank" rel="noreferrer">
                        {row.landingLabel || row.landingHref}
                      </a>
                    </div>
                  ) : null}
                </TableCell>
                <TableCell className="tabular-nums">
                  {row.gsc ? (
                    <>
                      {row.gsc.impressions} imp
                      <div className="text-xs text-muted-foreground">
                        {(row.gsc.ctr * 100).toFixed(1)}% · pos {row.gsc.position.toFixed(1)}
                      </div>
                    </>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    {row.coverage === "draft" && row.postId ? (
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/admin/blogs/${row.postId}`}>Finish draft</Link>
                      </Button>
                    ) : (
                      <Button asChild size="sm">
                        <Link href={writeBlogHref(row)}>Write blog</Link>
                      </Button>
                    )}
                    <Button asChild variant="outline" size="sm">
                      <Link href={kitHref(row.keyword)}>Kit</Link>
                    </Button>
                    {row.landingHref ? (
                      <Button asChild variant="outline" size="sm">
                        <a href={row.landingHref} target="_blank" rel="noreferrer">
                          Landing
                        </a>
                      </Button>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </AdminDataTable>
    </>
  );
}
