import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { centresInScope, loadLocations, readScope } from "@/lib/admin/scope";
import { KIND_LABELS, occupancy } from "@/lib/admin/inventory";
import { createCentre, createCity } from "./actions";
import PageHeader from "@/components/admin/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function inventorySummary(rows) {
  const counts = {};
  for (const row of rows) counts[row.kind] = (counts[row.kind] || 0) + 1;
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
  const { supabase, admin } = await requireAdmin();
  const [{ cities, centres, ready }, scope] = await Promise.all([loadLocations(supabase), readScope()]);
  const visible = centresInScope(scope, centres);
  const isOwner = ["admin", "owner"].includes(admin.role);
  const error = typeof sp.error === "string" ? sp.error.slice(0, 200) : null;

  const { data: inventory } = visible.length
    ? await supabase.from("inventory_units").select("centre_id, kind, seats, status").in("centre_id", visible.map((c) => c.id))
    : { data: [] };
  const rows = inventory || [];
  const overall = occupancy(rows);
  const capacity = visible.reduce((sum, c) => sum + (c.seat_capacity || 0), 0);
  const visibleCities = cities.filter((city) => visible.some((c) => c.city_id === city.id));

  return (
    <>
      <PageHeader title="Locations" description="Cities, centres and the desks, cabins and rooms inside them." />

      {!ready ? (
        <Alert>
          <AlertTitle>Locations aren’t set up in the database yet</AlertTitle>
          <AlertDescription>
            Apply the migration <code>supabase/migrations/20261212120000_locations_and_staff_roles.sql</code> to create the cities,
            centres and inventory tables. It also adds Lucknow and its three centres.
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
          ["Desk occupancy", overall.percent === null ? "—" : `${overall.percent}%`, `${overall.taken} of ${overall.total} listed seats taken`],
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
                {city.gstin ? <Badge variant="secondary">GSTIN {city.gstin}</Badge> : <Badge variant="outline">No GSTIN yet</Badge>}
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
                    <TableHead className="text-right">Seats</TableHead>
                    <TableHead>Inventory</TableHead>
                    <TableHead className="text-right">Desk occupancy</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cityCentres.map((centre) => {
                    const own = rows.filter((r) => r.centre_id === centre.id);
                    const occ = occupancy(own);
                    return (
                      <TableRow key={centre.id}>
                        <TableCell className="max-w-xs whitespace-normal">
                          <div className="font-medium">{centre.name}</div>
                          <div className="text-xs text-muted-foreground">{centre.address}</div>
                        </TableCell>
                        <TableCell>{centre.is_24h ? <Badge>24 hours</Badge> : centre.hours || "—"}</TableCell>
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

      {ready && isOwner ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Add a city</CardTitle>
              <CardDescription>Each state needs its own GSTIN; a new city in the same state can reuse it.</CardDescription>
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
                <Field id="city-entity" label="Legal entity (optional)">
                  <Input id="city-entity" name="legal_entity_name" />
                </Field>
                <Field id="city-gstin" label="GSTIN (optional)">
                  <Input id="city-gstin" name="gstin" maxLength={15} className="uppercase" />
                </Field>
                <Button type="submit" className="justify-self-start">
                  Add city
                </Button>
              </form>
            </CardContent>
          </Card>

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
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field id="centre-hours" label="Hours">
                      <Input id="centre-hours" name="hours" placeholder="9 am–9 pm" />
                    </Field>
                    <Field id="centre-seats" label="Seat capacity">
                      <Input id="centre-seats" name="seat_capacity" type="number" min={0} />
                    </Field>
                  </div>
                  <Label className="font-normal">
                    <input type="checkbox" name="is_24h" className="size-4 accent-primary" /> Open 24 hours
                  </Label>
                  <Button type="submit" className="justify-self-start">
                    Add centre
                  </Button>
                </form>
              ) : (
                <p className="text-sm text-muted-foreground">Add a city first.</p>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </>
  );
}
