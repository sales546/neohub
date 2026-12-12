import { DOC_KINDS } from "@/lib/admin/onboarding";
import { fmtDate } from "@/lib/admin/time";
import { requirePortal } from "@/lib/portal";
import { uploadDocument } from "../actions";
import { Field, Notices, PickSelect } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default async function PortalDocuments({ searchParams }) {
  const sp = await searchParams;
  const { supabase, isAdmin } = await requirePortal();
  const { data } = await supabase.from("company_documents").select("*").order("created_at", { ascending: false });
  const label = Object.fromEntries(DOC_KINDS);
  return (
    <>
      <PageHeader title="Documents" description="Your agreement, KYC and certificates on file with NeoHub." />
      <Notices sp={sp} />
      <Card>
        <CardContent className="grid gap-2 pt-6 text-sm">
          {(data || []).length ? data.map((d) => (
            <a key={d.id} className="flex justify-between hover:text-primary" href={`/api/files?bucket=company-documents&path=${encodeURIComponent(d.file_path)}`} target="_blank" rel="noreferrer">
              <span>{label[d.kind] || d.kind} · {d.file_name}</span><span className="text-muted-foreground">{d.expires_on ? `expires ${fmtDate(d.expires_on)}` : fmtDate(d.created_at)}</span>
            </a>
          )) : <p className="text-muted-foreground">No documents yet.</p>}
        </CardContent>
      </Card>
      {isAdmin ? (
        <Card>
          <CardHeader><CardTitle>Upload</CardTitle></CardHeader>
          <CardContent>
            <form action={uploadDocument} className="grid gap-3 md:grid-cols-4">
              <Field id="kind" label="Type"><PickSelect id="kind" name="kind" options={DOC_KINDS.filter(([k]) => k !== "agreement")} /></Field>
              <Field id="file" label="File (PDF or image, max 4 MB)" className="md:col-span-2"><Input id="file" name="file" type="file" accept="application/pdf,image/*" required /></Field>
              <Field id="expires_on" label="Expires on"><Input id="expires_on" name="expires_on" type="date" /></Field>
              <Button type="submit" className="md:justify-self-start">Upload</Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
