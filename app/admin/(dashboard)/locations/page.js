import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { centresInScope, loadLocations, readScope } from "@/lib/admin/scope";
import { KIND_LABELS, occupancy } from "@/lib/admin/inventory";
import { createCentre, createCity, createGstRegistration, createLegalEntity } from "./actions";
import PageHeader from "@/components/admin/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SubmitButton } from "@/components/ui/form-fields";
import InkStrokeCheckbox from "@/components/ui/ink-stroke-checkbox";

function inventorySummary(units) {
  const counts = {};
  for (const unit of units) counts[unit.kind] = (counts[unit.kind] || 0) + 1;
  const parts = Object.entries(counts).map(([kind, n]) => `${n} ${KIND_LABELS[kind] || kind}${n === 1 ? "" : "s"}`);
  return parts.length ? parts.join(" · ") : "No inventory yet";
}

function Field({ id, label, children }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

export default async function LocationsPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase, can } = await requireAdmin();
  const [{ cities, centres, ready }, scope] = await Promise.all([loadLocations(supabase), readScope()]);
  const visible = centresInScope(scope, centres);
  const error = typeof sp.error === "string" ? sp.error.slice(0, 200) : null;
  const centreIds = visible.map((c) => c.id);

  const [unitsRes, allocationsRes, entitiesRes, registrationsRes] = await Promise.all([
    centreIds.length ? supabase.from("inventory_units").select("id, centre_id, kind, seats, status").in("centre_id", centreIds) : { data: [] },
    centreIds.length
      ? supabase.from("inventory_allocations").select("inventory_unit_id, seats, starts_on, ends_on, status").eq("status", "active")
      : { data: [] },
    supabase.from("legal_entities").select("id, name, pan").order("name"),
    supabase.from("gst_registrations").select("id, legal_entity_id, gstin, state").order("gstin"),
  ]);
  const units = unitsRes.data || [];
  const allocations = allocationsRes.data || [];
  const entities = entitiesRes.data || [];
  const registrations = registrationsRes.data || [];
  const gstById = Object.fromEntries(registrations.map((r) => [r.id, r]));

  const overall = occupancy(units, allocations);
  const capacity = visible.reduce((sum, c) => sum + (c.seat_capacity || 0), 0);
  const visibleCities = cities.filter((city) => visible.some((c) => c.city_id === city.id));

  return (
    <>
      <PageHeader title="Locations" description="Cities, centres, their GST registrations and the desks, cabins and rooms inside them." />

      {!ready ? (
        <Alert>
          <AlertTitle>Locations aren’t set up in the database yet</AlertTitle>
          <AlertDescription>
            Apply the migrations in <code>supabase/migrations</code> to create the locations, GST and allocation tables.
          </AlertDescription>
        </Alert>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Cities", visibleCities.length, "In your current view"],
          ["Centres", visible.length, `${visible.filter((c) => c.is_24h).length} open 24 hours`],
          ["Seat capacity", capacity, "As set on each centre"],
          ["Desk occupancy", overall.percent === null ? "—" : `${overall.percent}%`, `${overall.taken} of ${overall.total} sellable seats allocated today`],
        ].map(([label, value, hint]) => (
          <Card key={label}>
            <CardHeader>
              <CardDescription>{label}</CardDescription>
              <CardTitle className="text-3xl tabular-nums">{value}</CardTitle>
            </CardHeader>
            <CardFooter className="text-sm text-muted-foreground">{hint}</CardFooter>
          </Card>
        ))}
      </div>

      {visibleCities.map((city) => {
        const cityCentres = visible.filter((c) => c.city_id === city.id);
        return (
          <Card key={city.id}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                {city.name}
                <Badge variant="outline">{city.state}</Badge>
              </CardTitle>
              <CardDescription>
                {cityCentres.length} {cityCentres.length === 1 ? "centre" : "centres"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Centre</TableHead>
                    <TableHead>Hours</TableHead>
                    <TableHead>GST registration</TableHead>
                    <TableHead className="text-right">Seats</TableHead>
                    <TableHead>Inventory</TableHead>
                    <TableHead className="text-right">Desk occupancy</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cityCentres.map((centre) => {
                    const own = units.filter((u) => u.centre_id === centre.id);
                    const occ = occupancy(own, allocations);
                    const gst = gstById[centre.gst_registration_id];
                    return (
                      <TableRow key={centre.id}>
                        <TableCell className="max-w-xs whitespace-normal">
                          <div className="font-medium">{centre.name}</div>
                          <div className="text-xs text-muted-foreground">{centre.address}</div>
                        </TableCell>
                        <TableCell>{centre.is_24h ? <Badge>24 hours</Badge> : centre.hours || "—"}</TableCell>
                        <TableCell>
                          {gst ? <span className="font-mono text-xs">{gst.gstin}</span> : <Badge variant="outline">Not linked</Badge>}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{centre.seat_capacity ?? "—"}</TableCell>
                        <TableCell className="text-muted-foreground">{inventorySummary(own)}</TableCell>
                        <TableCell className="text-right tabular-nums">{occ.percent === null ? "—" : `${occ.percent}%`}</TableCell>
                        <TableCell className="text-right">
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/admin/locations/${centre.id}`}>Manage</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        );
      })}

      {ready ? (
        <Card>
          <CardHeader>
            <CardTitle>Legal entities and GST registrations</CardTitle>
            <CardDescription>
              Invoices are issued by a GST registration, not by a city. Each centre links to one registration.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6">
            {entities.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Legal entity</TableHead>
                    <TableHead>PAN</TableHead>
                    <TableHead>GST registrations</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entities.map((entity) => (
                    <TableRow key={entity.id}>
                      <TableCell className="font-medium">{entity.name}</TableCell>
                      <TableCell className="font-mono text-xs">{entity.pan || "—"}</TableCell>
                      <TableCell className="whitespace-normal">
                        {registrations
                          .filter((r) => r.legal_entity_id === entity.id)
                          .map((r) => (
                            <div key={r.id} className="text-sm">
                              <span className="font-mono text-xs">{r.gstin}</span> <span className="text-muted-foreground">· {r.state}</span>
                            </div>
                          ))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-muted-foreground">No legal entities yet. Billing (Phase 1B) needs at least one, with its GST registration.</p>
            )}

            {can("finance.entity.manage") ? (
              <div className="grid gap-6 lg:grid-cols-2">
                <form action={createLegalEntity} className="grid gap-4 rounded-lg border p-4">
                  <h3 className="font-medium">Add a legal entity</h3>
                  <Field id="entity-name" label="Registered name">
                    <Input id="entity-name" name="name" placeholder="NeoHub Spaces Pvt Ltd" required />
                  </Field>
                  <Field id="entity-pan" label="PAN (optional)">
                    <Input id="entity-pan" name="pan" maxLength={10} className="uppercase" />
                  </Field>
                  <SubmitButton className="justify-self-start">
                    Add legal entity
                  </SubmitButton>
                </form>

                <form action={createGstRegistration} className="grid gap-4 rounded-lg border p-4">
                  <h3 className="font-medium">Add a GST registration</h3>
                  {entities.length ? (
                    <>
                      <Field id="gst-entity" label="Legal entity">
                        <Select name="legal_entity_id" defaultValue={entities[0].id}>
                          <SelectTrigger id="gst-entity" className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {entities.map((entity) => (
                              <SelectItem key={entity.id} value={entity.id}>
                                {entity.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field id="gst-gstin" label="GSTIN">
                          <Input id="gst-gstin" name="gstin" maxLength={15} className="uppercase" required />
                        </Field>
                        <Field id="gst-state" label="State / UT">
                          <Input id="gst-state" name="state" placeholder="Uttar Pradesh" required />
                        </Field>
                      </div>
                      <Field id="gst-address" label="Registered address (optional)">
                        <Input id="gst-address" name="registered_address" />
                      </Field>
                      <SubmitButton className="justify-self-start">
                        Add GST registration
                      </SubmitButton>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">Add a legal entity first.</p>
                  )}
                </form>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {ready && (can("locations.city.manage") || can("locations.centre.create")) ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {can("locations.city.manage") ? (
            <Card>
              <CardHeader>
                <CardTitle>Add a city</CardTitle>
                <CardDescription>A city groups centres. Its GST registration is set per centre.</CardDescription>
              </CardHeader>
              <CardContent>
                <form action={createCity} className="grid gap-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field id="city-name" label="City">
                      <Input id="city-name" name="name" placeholder="Noida" required />
                    </Field>
                    <Field id="city-state" label="State / UT">
                      <Input id="city-state" name="state" placeholder="Uttar Pradesh" required />
                    </Field>
                  </div>
                  <SubmitButton className="justify-self-start">
                    Add city
                  </SubmitButton>
                </form>
              </CardContent>
            </Card>
          ) : null}

          {can("locations.centre.create") ? (
            <Card>
              <CardHeader>
                <CardTitle>Add a centre</CardTitle>
                <CardDescription>Its desks, cabins and rooms are added on the centre’s page.</CardDescription>
              </CardHeader>
              <CardContent>
                {cities.length ? (
                  <form action={createCentre} className="grid gap-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field id="centre-city" label="City">
                        <Select name="city_id" defaultValue={cities[0].id}>
                          <SelectTrigger id="centre-city" className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {cities.map((city) => (
                              <SelectItem key={city.id} value={city.id}>
                                {city.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field id="centre-name" label="Centre name">
                        <Input id="centre-name" name="name" required />
                      </Field>
                    </div>
                    <Field id="centre-address" label="Address">
                      <Input id="centre-address" name="address" required />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Field id="centre-hours" label="Hours">
                        <Input id="centre-hours" name="hours" placeholder="9 am–9 pm" />
                      </Field>
                      <Field id="centre-seats" label="Seat capacity">
                        <Input id="centre-seats" name="seat_capacity" type="number" min={0} />
                      </Field>
                      <Field id="centre-gst" label="GST registration">
                        <Select name="gst_registration_id" defaultValue="none">
                          <SelectTrigger id="centre-gst" className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Not linked yet</SelectItem>
                            {registrations.map((r) => (
                              <SelectItem key={r.id} value={r.id}>
                                {r.gstin}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                    </div>
                    <InkStrokeCheckbox name="is_24h" label="Open 24 hours" />
                    <SubmitButton className="justify-self-start">
                      Add centre
                    </SubmitButton>
                  </form>
                ) : (
                  <p className="text-sm text-muted-foreground">Add a city first.</p>
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
