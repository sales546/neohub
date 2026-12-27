import { requirePermission } from "@/lib/admin";
import { fmtDateTime } from "@/lib/admin/time";
import { toggleRule } from "../settings/actions";
import { Notices } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/form-fields";

export default async function AutomationPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("automation.manage");
  const { data } = await supabase.from("automation_rules").select("*").order("name");
  return (
    <>
      <PageHeader title="Automation" description={`Rules run every morning at 8 AM IST.${process.env.CRON_SECRET ? "" : " Set CRON_SECRET to switch the daily run on."}`} />
      <Notices sp={sp} />
      <div className="grid gap-4 md:grid-cols-2">
        {(data || []).map((r) => (
          <Card key={r.key}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">{r.name}<Badge variant={r.enabled ? "default" : "outline"}>{r.enabled ? "on" : "off"}</Badge></CardTitle>
              <CardDescription>{r.description}</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-4 text-xs text-muted-foreground">
              <span>{r.last_run_at ? `Last run ${fmtDateTime(r.last_run_at)} · ${r.last_result}` : "Not run yet"}</span>
              <form action={toggleRule}><input type="hidden" name="key" value={r.key} /><input type="hidden" name="on" value={r.enabled ? "0" : "1"} />
                <SubmitButton size="sm" variant="outline">{r.enabled ? "Turn off" : "Turn on"}</SubmitButton></form>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
