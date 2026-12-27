import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { INVENTORY_KINDS, INVENTORY_STATUSES, KIND_LABELS, isLive, occupancy, todayIST } from "@/lib/admin/inventory";
import {
  createAllocation,
  createInventoryUnit,
  endAllocation,
  setCentreGstRegistration,
  setCentreHours,
  updateInventoryStatus,
} from "../actions";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DateField, SubmitButton } from "@/components/ui/form-fields";
import InkStrokeCheckbox from "@/components/ui/ink-stroke-checkbox";

const inr = (value) =>
  value == null ? "—" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
const SEATED = ["desk", "cabin", "virtual_office"];

function Field({ id, label, children, className }) {
  return (
    <div className={`grid gap-2 ${className || ""}`}>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

export default async function CentrePage({ params, searchParams }) {
  const [{ centreId }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(centreId)) notFound();

  const { supabase, can } = await requireAdmin();
  const { data: centre } = await supabase
    .from("centres")
    .select("id, name, address, hours, is_24h, opens_at, closes_at, lat, lng, seat_capacity, gst_registration_id, cities(name)")
    .eq("id", centreId)
    .maybeSingle();
  if (!centre) notFound();

  const [{ data: units }, { data: registrations }] = await Promise.all([
    supabase
      .from("inventory_units")
      .select("id, centre_id, kind, code, seats, monthly_rate, hourly_rate, status, notes")
      .eq("centre_id", centreId)
      .order("kind")
      .order("code"),
    supabase.from("gst_registrations").select("id, gstin, state").order("gstin"),
  ]);
  const rows = units || [];
  const unitIds = rows.map((u) => u.id);
  const { data: allocationData } = unitIds.length
    ? await supabase
        .from("inventory_allocations")
        .select("id, inventory_unit_id, client_name, seats, starts_on, ends_on, monthly_rate, status, release_reason")
        .in("inventory_unit_id", unitIds)
        .order("starts_on", { ascending: false })
        .limit(200)
    : { data: [] };
  const allocations = allocationData || [];

  const today = todayIST();
  const occ = occupancy(rows, allocations, today);
  const unitCode = Object.fromEntries(rows.map((u) => [u.id, u.code]));
  const liveFor = (unitId) => allocations.find((a) => a.inventory_unit_id === unitId && isLive(a, today));
  const current = allocations.filter((a) => a.status === "active" && (!a.ends_on || a.ends_on >= today));
  const history = allocations.filter((a) => !current.includes(a)).slice(0, 20);
  const gst = (registrations || []).find((r) => r.id === centre.gst_registration_id);
  const manageUnits = can("locations.inventory.manage");
  const manageAllocations = can("inventory.allocation.manage");
  const error = typeof sp.error === "string" ? sp.error.slice(0, 200) : null;

  return (
    <>
      <PageHeader
        title={centre.name}
        description={`${centre.cities?.name ? `${centre.cities.name} · ` : ""}${centre.address}`}
        actions={
          <Button asChild variant="outline">
            <Link href="/admin/locations">
              <ArrowLeft /> All locations
            </Link>
          </Button>
        }
      />

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Hours", centre.is_24h ? "24 hours" : centre.hours || "—", "Shown to staff and clients"],
          ["GST registration", gst ? gst.gstin : "Not linked", gst ? gst.state : "Needed before billing"],
          ["Desk occupancy", occ.percent === null ? "—" : `${occ.percent}%`, `${occ.taken} of ${occ.total} sellable seats allocated today`],
          ["Units", rows.length, `${current.length} current or upcoming allocations`],
        ].map(([label, value, hint]) => (
          <Card key={label}>
            <CardHeader>
              <CardDescription>{label}</CardDescription>
              <CardTitle className={`text-2xl tabular-nums ${label === "GST registration" ? "font-mono text-base" : ""}`}>{value}</CardTitle>
            </CardHeader>
            <CardFooter className="text-sm text-muted-foreground">{hint}</CardFooter>
          </Card>
        ))}
      </div>

      {can("locations.centre.update") ? (
        <Card>
          <CardHeader>
            <CardTitle>Opening hours & location</CardTitle>
            <CardDescription>Ticket SLA clocks run only in opening hours. Staff check-in works within 300 m of the location.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={setCentreHours} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="centre_id" value={centre.id} />
              <Field id="opens_at" label="Opens"><Input id="opens_at" name="opens_at" type="time" defaultValue={centre.opens_at?.slice(0, 5) || "09:00"} /></Field>
              <Field id="closes_at" label="Closes"><Input id="closes_at" name="closes_at" type="time" defaultValue={centre.closes_at?.slice(0, 5) || "21:00"} /></Field>
              <InkStrokeCheckbox name="is_24h" defaultChecked={centre.is_24h} label="Open 24 hours" />
              <Field id="lat" label="Latitude"><Input id="lat" name="lat" inputMode="decimal" defaultValue={centre.lat ?? ""} placeholder="26.8467" className="w-32" /></Field>
              <Field id="lng" label="Longitude"><Input id="lng" name="lng" inputMode="decimal" defaultValue={centre.lng ?? ""} placeholder="80.9462" className="w-32" /></Field>
              <SubmitButton variant="outline">Save</SubmitButton>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {can("finance.entity.manage") ? (
        <Card>
          <CardHeader>
            <CardTitle>GST registration</CardTitle>
            <CardDescription>Invoices for clients at this centre will be issued under this registration.</CardDescription>
          </CardHeader>
          <CardContent>
            {registrations?.length ? (
              <form action={setCentreGstRegistration} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="centre_id" value={centre.id} />
                <Field id="centre-gst" label="Registration" className="min-w-64">
                  <Select name="gst_registration_id" defaultValue={centre.gst_registration_id || "none"}>
                    <SelectTrigger id="centre-gst" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Not linked</SelectItem>
                      {registrations.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.gstin} · {r.state}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <SubmitButton variant="outline">
                  Save
                </SubmitButton>
              </form>
            ) : (
              <p className="text-sm text-muted-foreground">
                Add a legal entity and GST registration on the <Link className="text-primary underline-offset-4 hover:underline" href="/admin/locations">Locations</Link> page first.
              </p>
            )}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Inventory</CardTitle>
          <CardDescription>Desks, cabins, rooms and virtual office slots. Occupancy comes from allocations.</CardDescription>
        </CardHeader>
        <CardContent>
          {!rows.length ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No units yet{manageUnits ? ": add the first one below." : "."}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Seats</TableHead>
                  <TableHead className="text-right">Monthly</TableHead>
                  <TableHead className="text-right">Hourly</TableHead>
                  <TableHead>Allocated to today</TableHead>
                  <TableHead>Status</TableHead>
                  {manageUnits ? <TableHead>Change</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((unit) => {
                  const live = liveFor(unit.id);
                  return (
                    <TableRow key={unit.id}>
                      <TableCell>
                        <div className="font-medium">{unit.code}</div>
                        {unit.notes ? <div className="text-xs text-muted-foreground">{unit.notes}</div> : null}
                      </TableCell>
                      <TableCell>{KIND_LABELS[unit.kind] || unit.kind}</TableCell>
                      <TableCell className="text-right tabular-nums">{unit.seats}</TableCell>
                      <TableCell className="text-right tabular-nums">{inr(unit.monthly_rate)}</TableCell>
                      <TableCell className="text-right tabular-nums">{inr(unit.hourly_rate)}</TableCell>
                      <TableCell>{live ? live.client_name : <span className="text-muted-foreground">—</span>}</TableCell>
                      <TableCell>
                        <StatusBadge status={unit.status} />
                      </TableCell>
                      {manageUnits ? (
                        <TableCell>
                          <form action={updateInventoryStatus} className="flex items-center gap-2">
                            <input type="hidden" name="id" value={unit.id} />
                            <input type="hidden" name="centre_id" value={centre.id} />
                            <Select name="status" defaultValue={unit.status}>
                              <SelectTrigger size="sm" className="w-36" aria-label={`Status for ${unit.code}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {INVENTORY_STATUSES.map((s) => (
                                  <SelectItem key={s} value={s} className="capitalize">
                                    {s}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <SubmitButton variant="outline" size="sm">
                              Save
                            </SubmitButton>
                          </form>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Allocations</CardTitle>
          <CardDescription>Who holds which unit, and for which dates. A unit can’t be allocated twice for overlapping dates.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          {current.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Unit</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead className="text-right">Seats</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead className="text-right">Monthly</TableHead>
                  {manageAllocations ? <TableHead /> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {current.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{unitCode[a.inventory_unit_id]}</TableCell>
                    <TableCell>
                      {a.client_name} {a.starts_on > today ? <Badge variant="outline">Upcoming</Badge> : null}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{a.seats}</TableCell>
                    <TableCell className="tabular-nums">{a.starts_on}</TableCell>
                    <TableCell className="tabular-nums">{a.ends_on || "Open-ended"}</TableCell>
                    <TableCell className="text-right tabular-nums">{inr(a.monthly_rate)}</TableCell>
                    {manageAllocations ? (
                      <TableCell>
                        <form action={endAllocation} className="flex items-center justify-end gap-2">
                          <input type="hidden" name="id" value={a.id} />
                          <input type="hidden" name="centre_id" value={centre.id} />
                          <Input name="release_reason" placeholder="Reason (optional)" className="h-8 w-40" aria-label="Release reason" />
                          <SubmitButton variant="outline" size="sm">
                            {a.starts_on > today ? "Cancel" : "End today"}
                          </SubmitButton>
                        </form>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground">No current allocations.</p>
          )}

          {manageAllocations && rows.some((u) => SEATED.includes(u.kind)) ? (
            <form action={createAllocation} className="grid gap-4 rounded-lg border p-4 md:grid-cols-3 xl:grid-cols-6">
              <input type="hidden" name="centre_id" value={centre.id} />
              <h3 className="font-medium md:col-span-3 xl:col-span-6">Allocate a unit</h3>
              <Field id="alloc-unit" label="Unit">
                <Select name="inventory_unit_id" defaultValue={rows.find((u) => SEATED.includes(u.kind)).id}>
                  <SelectTrigger id="alloc-unit" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {rows
                      .filter((u) => SEATED.includes(u.kind))
                      .map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.code} · {KIND_LABELS[u.kind]}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field id="alloc-client" label="Client" className="xl:col-span-2">
                <Input id="alloc-client" name="client_name" placeholder="Company name" required />
              </Field>
              <Field id="alloc-seats" label="Seats">
                <Input id="alloc-seats" name="seats" type="number" min={1} defaultValue={1} />
              </Field>
              <Field id="alloc-from" label="From">
                <DateField id="alloc-from" name="starts_on" defaultValue={today} required />
              </Field>
              <Field id="alloc-to" label="To (optional)">
                <DateField id="alloc-to" name="ends_on" />
              </Field>
              <Field id="alloc-rate" label="Monthly rate (₹, before GST)">
                <Input id="alloc-rate" name="monthly_rate" type="number" min={0} step="1" />
              </Field>
              <SubmitButton className="justify-self-start self-end">
                Allocate
              </SubmitButton>
            </form>
          ) : null}

          {history.length ? (
            <details className="text-sm">
              <summary className="cursor-pointer text-muted-foreground">Past and cancelled allocations ({history.length})</summary>
              <Table className="mt-3">
                <TableBody>
                  {history.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium">{unitCode[a.inventory_unit_id]}</TableCell>
                      <TableCell>{a.client_name}</TableCell>
                      <TableCell className="tabular-nums">
                        {a.starts_on} → {a.ends_on || "—"}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={a.status} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">{a.release_reason || ""}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </details>
          ) : null}
        </CardContent>
      </Card>

      {manageUnits ? (
        <Card>
          <CardHeader>
            <CardTitle>Add a unit</CardTitle>
            <CardDescription>A desk, cabin, room or virtual office slot. Rates are before GST.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={createInventoryUnit} className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
              <input type="hidden" name="centre_id" value={centre.id} />
              <Field id="unit-kind" label="Type">
                <Select name="kind" defaultValue="desk">
                  <SelectTrigger id="unit-kind" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INVENTORY_KINDS.map((kind) => (
                      <SelectItem key={kind} value={kind}>
                        {KIND_LABELS[kind]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field id="unit-code" label="Code">
                <Input id="unit-code" name="code" placeholder="D-12" required />
              </Field>
              <Field id="unit-seats" label="Seats">
                <Input id="unit-seats" name="seats" type="number" min={0} defaultValue={1} />
              </Field>
              <Field id="unit-monthly" label="Monthly rate (₹)">
                <Input id="unit-monthly" name="monthly_rate" type="number" min={0} step="1" />
              </Field>
              <Field id="unit-hourly" label="Hourly rate (₹)">
                <Input id="unit-hourly" name="hourly_rate" type="number" min={0} step="1" />
              </Field>
              <Field id="unit-notes" label="Notes">
                <Input id="unit-notes" name="notes" placeholder="Window side" />
              </Field>
              <SubmitButton className="justify-self-start md:col-span-3 xl:col-span-6">
                Add unit
              </SubmitButton>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
