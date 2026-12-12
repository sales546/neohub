import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { INVENTORY_KINDS, INVENTORY_STATUSES, KIND_LABELS, occupancy } from "@/lib/admin/inventory";
import { createInventoryUnit, updateInventoryStatus } from "../actions";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const inr = (value) =>
  value == null ? "—" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

export default async function CentrePage({ params, searchParams }) {
  const [{ centreId }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(centreId)) notFound();

  const { supabase, admin } = await requireAdmin();
  const { data: centre } = await supabase
    .from("centres")
    .select("id, name, address, hours, is_24h, seat_capacity, cities(name)")
    .eq("id", centreId)
    .maybeSingle();
  if (!centre) notFound();

  const { data: units } = await supabase
    .from("inventory_units")
    .select("id, centre_id, kind, code, seats, monthly_rate, hourly_rate, status, notes")
    .eq("centre_id", centreId)
    .order("kind")
    .order("code");
  const rows = units || [];
  const occ = occupancy(rows);
  // The database enforces this too; here it only decides whether to show the edit controls.
  const canManage = ["admin", "owner", "city_manager", "centre_manager"].includes(admin.role);
  const error = typeof sp.error === "string" ? sp.error.slice(0, 200) : null;
  const byStatus = Object.fromEntries(INVENTORY_STATUSES.map((s) => [s, rows.filter((r) => r.status === s).length]));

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
          ["Seat capacity", centre.seat_capacity ?? "—", `${occ.total} seats listed as desks and cabins`],
          ["Desk occupancy", occ.percent === null ? "—" : `${occ.percent}%`, `${occ.taken} seats occupied`],
          ["Units", rows.length, `${byStatus.available} available · ${byStatus.reserved} reserved · ${byStatus.blocked} blocked`],
        ].map(([label, value, hint]) => (
          <Card key={label}>
            <CardHeader>
              <CardDescription>{label}</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
            </CardHeader>
            <CardFooter className="text-sm text-muted-foreground">{hint}</CardFooter>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Inventory</CardTitle>
          <CardDescription>Desks, cabins, rooms and virtual office slots at this centre.</CardDescription>
        </CardHeader>
        <CardContent>
          {!rows.length ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No units yet{canManage ? ": add the first one below." : "."}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Seats</TableHead>
                  <TableHead className="text-right">Monthly</TableHead>
                  <TableHead className="text-right">Hourly</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage ? <TableHead>Change</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((unit) => (
                  <TableRow key={unit.id}>
                    <TableCell>
                      <div className="font-medium">{unit.code}</div>
                      {unit.notes ? <div className="text-xs text-muted-foreground">{unit.notes}</div> : null}
                    </TableCell>
                    <TableCell>{KIND_LABELS[unit.kind] || unit.kind}</TableCell>
                    <TableCell className="text-right tabular-nums">{unit.seats}</TableCell>
                    <TableCell className="text-right tabular-nums">{inr(unit.monthly_rate)}</TableCell>
                    <TableCell className="text-right tabular-nums">{inr(unit.hourly_rate)}</TableCell>
                    <TableCell>
                      <StatusBadge status={unit.status} />
                    </TableCell>
                    {canManage ? (
                      <TableCell>
                        <form action={updateInventoryStatus} className="flex items-center gap-2">
                          <input type="hidden" name="id" value={unit.id} />
                          <input type="hidden" name="centre_id" value={centre.id} />
                          <Select name="status" defaultValue={unit.status}>
                            <SelectTrigger size="sm" className="w-32" aria-label={`Status for ${unit.code}`}>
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
                          <Button type="submit" variant="outline" size="sm">
                            Save
                          </Button>
                        </form>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle>Add a unit</CardTitle>
            <CardDescription>A desk, cabin, room or virtual office slot. Rates are before GST.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={createInventoryUnit} className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
              <input type="hidden" name="centre_id" value={centre.id} />
              <div className="grid gap-2">
                <Label htmlFor="unit-kind">Type</Label>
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
              </div>
              <div className="grid gap-2">
                <Label htmlFor="unit-code">Code</Label>
                <Input id="unit-code" name="code" placeholder="D-12" required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="unit-seats">Seats</Label>
                <Input id="unit-seats" name="seats" type="number" min={0} defaultValue={1} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="unit-monthly">Monthly rate (₹)</Label>
                <Input id="unit-monthly" name="monthly_rate" type="number" min={0} step="1" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="unit-hourly">Hourly rate (₹)</Label>
                <Input id="unit-hourly" name="hourly_rate" type="number" min={0} step="1" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="unit-notes">Notes</Label>
                <Input id="unit-notes" name="notes" placeholder="Window side" />
              </div>
              <Button type="submit" className="justify-self-start md:col-span-3 xl:col-span-6">
                Add unit
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
