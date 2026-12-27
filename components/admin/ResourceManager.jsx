import Link from "next/link";
import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { REF_LABELS, RESOURCES } from "@/lib/admin/resources";
import { fmtDate, fmtDateTime, toISTInput } from "@/lib/admin/time";
import { inr } from "@/lib/billing";
import { deleteResource, saveResource } from "@/app/admin/(dashboard)/resource-actions";
import { Field, Notices, PickSelect, centreOptions } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import InkStrokeCheckbox from "@/components/ui/ink-stroke-checkbox";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/rich-table";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmSubmit } from "@/components/ui/form-fields";
import { DateField, SubmitButton } from "@/components/ui/form-fields";

function cell(row, [key, , format], refs, centresById, rsvps) {
  const v = row[key];
  switch (format) {
    case "date": return fmtDate(v);
    case "datetime": return fmtDateTime(v);
    case "money": return inr(v);
    case "bool": return v ? "Yes" : "No";
    case "count": return Array.isArray(v) ? v.length : 0;
    case "minutes": return v >= 60 ? `${Math.round((v / 60) * 10) / 10} h` : `${v} min`;
    case "status": return v ? <StatusBadge status={v}>{String(v).replace(/_/g, " ")}</StatusBadge> : "—";
    case "ref": return refs[key]?.[v] || "—";
    case "centre": return v ? centresById[v]?.name || "—" : "All centres";
    case "rsvps": return rsvps?.[v] || 0;
    case "lowstock": return Number(v) <= Number(row.reorder_level) ? <Badge variant="destructive">{v} · reorder</Badge> : v;
    default: return v ?? "—";
  }
}

function Input_({ field, value, centres }) {
  const id = `f-${field.name}`;
  const common = { id, name: field.name, required: field.required, placeholder: field.placeholder };
  switch (field.type) {
    case "textarea": return <Textarea {...common} defaultValue={value ?? ""} rows={3} />;
    case "list": return <Textarea {...common} defaultValue={(value || []).join("\n")} rows={5} />;
    case "number": return <Input {...common} type="number" step="any" min={0} defaultValue={value ?? ""} />;
    case "date": return <DateField {...common} defaultValue={value ?? ""} />;
    case "time": return <Input {...common} type="time" defaultValue={value ? String(value).slice(0, 5) : ""} />;
    case "datetime": return <Input {...common} type="datetime-local" defaultValue={toISTInput(value)} />;
    case "email": return <Input {...common} type="email" defaultValue={value ?? ""} />;
    case "checkbox":
      return <InkStrokeCheckbox id={id} name={field.name} defaultChecked={value ?? field.default ?? false} />;
    case "select": return <PickSelect id={id} name={field.name} options={field.options} defaultValue={value ?? undefined} />;
    case "ref": return <PickSelect id={id} name={field.name} options={field.refOptions} blank={field.blank || "None"} defaultValue={value ?? undefined} />;
    case "centre": return <PickSelect id={id} name={field.name} options={centreOptions(centres)} blank={field.blank} defaultValue={value ?? undefined} />;
    default: return <Input {...common} defaultValue={value ?? ""} />;
  }
}

export default async function ResourceManager({ resource, searchParams }) {
  const cfg = RESOURCES[resource];
  const sp = (await searchParams) || {};
  const { supabase, can } = await requirePermission(cfg.read);
  const { centres, ids, byId } = await scopedCentres(supabase);
  const canWrite = can(cfg.write);

  let query = supabase.from(cfg.table).select("*").order(cfg.order[0], { ascending: cfg.order[1] }).limit(500);
  if (cfg.centre === true) query = query.in("centre_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  if (cfg.centre === "optional" && ids.length) query = query.or(`centre_id.is.null,centre_id.in.(${ids.join(",")})`);
  const { data: rows, error } = await query;

  const fields = [
    ...(cfg.centre ? [{ name: "centre_id", label: "Centre", type: "centre", required: cfg.centre === true, blank: cfg.centre === "optional" ? "All centres" : undefined }] : []),
    ...cfg.fields.map((f) => ({ ...f })), // copied: ref options are per request
  ];
  const refs = {};
  await Promise.all(
    fields
      .filter((f) => f.type === "ref")
      .map(async (f) => {
        const label = REF_LABELS[f.ref];
        const { data } = await supabase.from(f.ref).select(`id, ${label}`).order(label).limit(500);
        f.refOptions = (data || []).map((r) => [r.id, r[label]]);
        refs[f.name] = Object.fromEntries(f.refOptions);
      }),
  );
  let rsvps = null;
  if (cfg.columns.some((c) => c[2] === "rsvps") && rows?.length) {
    const { data } = await supabase.from("event_rsvps").select("event_id");
    rsvps = {};
    for (const r of data || []) rsvps[r.event_id] = (rsvps[r.event_id] || 0) + 1;
  }

  const editing = typeof sp.edit === "string" ? (rows || []).find((r) => r.id === sp.edit) : null;

  return (
    <>
      <PageHeader title={cfg.title} description={cfg.description} />
      <Notices sp={sp} />
      {error ? <p className="text-sm text-destructive">Could not load: {error.message}. Has the latest migration been applied?</p> : null}

      <Card>
        <CardContent>
          {rows?.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  {cfg.centre === true ? <TableHead>Centre</TableHead> : null}
                  {cfg.columns.map(([key, label]) => (
                    <TableHead key={key}>{label}</TableHead>
                  ))}
                  {canWrite ? <TableHead /> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    {cfg.centre === true ? <TableCell>{byId[row.centre_id]?.name || "—"}</TableCell> : null}
                    {cfg.columns.map((col) => (
                      <TableCell key={col[0]} className="max-w-xs whitespace-normal">
                        {cell(row, col, refs, byId, rsvps)}
                      </TableCell>
                    ))}
                    {canWrite ? (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button asChild variant="outline" size="sm">
                            <Link href={`${cfg.path}?edit=${row.id}`}>Edit</Link>
                          </Button>
                          <form action={deleteResource}>
                            <input type="hidden" name="_resource" value={resource} />
                            <input type="hidden" name="_id" value={row.id} />
                            <ConfirmSubmit variant="ghost" size="sm" className="text-destructive" title="Delete this entry?" description="It cannot be brought back." confirmLabel="Delete">
                              Delete
                            </ConfirmSubmit>
                          </form>
                        </div>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">Nothing here yet.</p>
          )}
        </CardContent>
      </Card>

      {canWrite ? (
        <Card id="form">
          <CardHeader>
            <CardTitle>{editing ? "Edit" : "Add"}</CardTitle>
            {editing ? (
              <CardDescription>
                <Link className="text-primary underline-offset-4 hover:underline" href={cfg.path}>
                  Cancel editing
                </Link>
              </CardDescription>
            ) : null}
          </CardHeader>
          <CardContent>
            <form action={saveResource} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <input type="hidden" name="_resource" value={resource} />
              {editing ? <input type="hidden" name="_id" value={editing.id} /> : null}
              {fields.map((field) => (
                <Field
                  key={field.name}
                  id={`f-${field.name}`}
                  label={field.label}
                  className={["textarea", "list"].includes(field.type) ? "md:col-span-2 xl:col-span-3" : undefined}
                >
                  <Input_ field={field} value={editing?.[field.name]} centres={centres} />
                </Field>
              ))}
              <SubmitButton className="justify-self-start md:col-span-2 xl:col-span-3">
                {editing ? "Save changes" : "Add"}
              </SubmitButton>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
