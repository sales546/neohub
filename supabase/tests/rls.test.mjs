// Runs every migration in supabase/migrations on an in-memory Postgres and checks row-level security per staff role.
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const MIG = process.argv[2] || new URL("../migrations", import.meta.url).pathname;
const db = new PGlite({ extensions: { btree_gist } });

// Minimal stand-ins for what Supabase provides.
await db.exec(`
  CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
  CREATE SCHEMA auth;
  CREATE TABLE auth.users (id uuid PRIMARY KEY, email text);
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
    $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  GRANT USAGE ON SCHEMA auth TO anon, authenticated;
  GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated;
  GRANT USAGE ON SCHEMA public TO anon, authenticated;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
`);

for (const file of readdirSync(MIG).filter((f) => f.endsWith(".sql")).sort()) {
  try {
    await db.exec(readFileSync(join(MIG, file), "utf8"));
    console.log("migrated", file);
  } catch (e) {
    console.log("MIGRATION FAILED", file, e.message);
    process.exit(1);
  }
}

// Fixture: a second city with one centre, and one user per role.
const U = {
  owner: "00000000-0000-0000-0000-000000000001",
  cityMgr: "00000000-0000-0000-0000-000000000002",
  centreMgr: "00000000-0000-0000-0000-000000000003",
  frontDesk: "00000000-0000-0000-0000-000000000004",
  unscoped: "00000000-0000-0000-0000-000000000005",
  stranger: "00000000-0000-0000-0000-000000000006",
  editor: "00000000-0000-0000-0000-000000000007",
};
await db.exec(`
  INSERT INTO public.cities (name, slug, state) VALUES ('Noida', 'noida', 'Uttar Pradesh');
  INSERT INTO public.centres (city_id, name, slug, address) SELECT id, 'Sector 62', 'sector-62', 'Noida' FROM public.cities WHERE slug = 'noida';
  INSERT INTO auth.users (id, email) VALUES
    ('${U.owner}', 'o@x'), ('${U.cityMgr}', 'c@x'), ('${U.centreMgr}', 'm@x'), ('${U.frontDesk}', 'f@x'),
    ('${U.unscoped}', 'u@x'), ('${U.stranger}', 's@x'), ('${U.editor}', 'e@x');
  INSERT INTO public.admin_users (user_id, email, role) VALUES
    ('${U.owner}', 'o@x', 'admin'), ('${U.cityMgr}', 'c@x', 'city_manager'), ('${U.centreMgr}', 'm@x', 'centre_manager'),
    ('${U.frontDesk}', 'f@x', 'front_desk'), ('${U.unscoped}', 'u@x', 'sales'), ('${U.editor}', 'e@x', 'editor');
  INSERT INTO public.staff_scopes (user_id, city_id) SELECT '${U.cityMgr}', id FROM public.cities WHERE slug = 'lucknow';
  INSERT INTO public.staff_scopes (user_id, centre_id) SELECT '${U.centreMgr}', id FROM public.centres WHERE slug = 'bhavya-corporate-tower';
  INSERT INTO public.staff_scopes (user_id, centre_id) SELECT '${U.frontDesk}', id FROM public.centres WHERE slug = 'bhavya-corporate-tower';
`);
const ids = Object.fromEntries((await db.query("SELECT slug, id FROM public.centres")).rows.map((r) => [r.slug, r.id]));
const noidaCity = (await db.query("SELECT id FROM public.cities WHERE slug = 'noida'")).rows[0].id;

async function as(user, sql) {
  await db.exec("RESET ROLE");
  await db.exec(`SELECT set_config('request.jwt.claim.sub', '${user || ""}', false)`);
  await db.exec(user ? "SET ROLE authenticated" : "SET ROLE anon");
  try {
    const r = await db.query(sql);
    return { ok: true, rows: r.rows, affected: r.affectedRows };
  } catch (e) {
    return { ok: false, error: e.message };
  } finally {
    await db.exec("RESET ROLE");
  }
}
const count = async (user, table) => (await as(user, `SELECT count(*)::int n FROM public.${table}`)).rows?.[0]?.n;

let failures = 0;
function expect(label, actual, wanted) {
  const pass = JSON.stringify(actual) === JSON.stringify(wanted);
  if (!pass) failures++;
  console.log(`${pass ? "PASS" : "FAIL"}  ${label}: got ${JSON.stringify(actual)}, want ${JSON.stringify(wanted)}`);
}
const unit = (centre, code) =>
  `INSERT INTO public.inventory_units (centre_id, kind, code) VALUES ('${ids[centre]}', 'desk', '${code}')`;

// What each user can see: [cities, centres]
for (const [name, user, cities, centres] of [
  ["owner", U.owner, 2, 4],
  ["city manager (Lucknow)", U.cityMgr, 1, 3],
  ["centre manager (Bhavya)", U.centreMgr, 1, 1],
  ["front desk (Bhavya)", U.frontDesk, 1, 1],
  ["staff with no scope", U.unscoped, 0, 0],
  ["editor (no scope)", U.editor, 0, 0],
  ["signed-in non-staff", U.stranger, 0, 0],
  ["anonymous", null, 0, 0],
]) {
  expect(`${name} sees cities/centres`, [await count(user, "cities"), await count(user, "centres")], [cities, centres]);
}

// Writes
expect("owner adds a city", (await as(U.owner, "INSERT INTO public.cities (name, slug, state) VALUES ('Pune','pune','MH')")).ok, true);
expect("city manager cannot add a city", (await as(U.cityMgr, "INSERT INTO public.cities (name, slug, state) VALUES ('Agra','agra','UP')")).ok, false);
expect("city manager edits own-city centre", (await as(U.cityMgr, `UPDATE public.centres SET hours = 'x' WHERE id = '${ids["experion"]}'`)).affected, 1);
expect("city manager cannot edit other-city centre", (await as(U.cityMgr, `UPDATE public.centres SET hours = 'x' WHERE id = '${ids["sector-62"]}'`)).affected, 0);
expect("city manager cannot move a centre to another city", (await as(U.cityMgr, `UPDATE public.centres SET city_id = '${noidaCity}' WHERE id = '${ids["experion"]}'`)).ok, false);
expect("centre manager cannot edit centre details", (await as(U.centreMgr, `UPDATE public.centres SET hours = 'x' WHERE id = '${ids["bhavya-corporate-tower"]}'`)).affected, 0);
expect("centre manager adds inventory to own centre", (await as(U.centreMgr, unit("bhavya-corporate-tower", "D-1"))).ok, true);
expect("centre manager cannot add inventory elsewhere", (await as(U.centreMgr, unit("cyber-heights", "D-1"))).ok, false);
expect("city manager adds inventory in own city", (await as(U.cityMgr, unit("cyber-heights", "D-2"))).ok, true);
expect("city manager cannot add inventory in other city", (await as(U.cityMgr, unit("sector-62", "D-1"))).ok, false);
expect("front desk cannot add inventory", (await as(U.frontDesk, unit("bhavya-corporate-tower", "D-9"))).ok, false);
expect("front desk can see own-centre inventory", await count(U.frontDesk, "inventory_units"), 1);
expect("city manager cannot grant itself scopes", (await as(U.cityMgr, `INSERT INTO public.staff_scopes (user_id, city_id) VALUES ('${U.cityMgr}', '${noidaCity}')`)).ok, false);
expect("staff cannot change their own role", (await as(U.frontDesk, `UPDATE public.admin_users SET role = 'owner' WHERE user_id = '${U.frontDesk}'`)).affected ?? 0, 0);
expect("anonymous cannot add inventory", (await as(null, unit("bhavya-corporate-tower", "D-7"))).ok, false);

// Phase 0.5: permissions replace is_admin() --------------------------------------------
await db.exec(`INSERT INTO public.leads (name, phone) VALUES ('Test lead', '9876543210')`);
const leadsFor = async (user) => (await as(user, "SELECT count(*)::int n FROM public.leads")).rows?.[0]?.n;
expect("front desk cannot read leads", await leadsFor(U.frontDesk), 0);
expect("editor cannot read leads", await leadsFor(U.editor), 0);
expect("sales reads leads", await leadsFor(U.unscoped), 1);
expect("city manager reads leads", await leadsFor(U.cityMgr), 1);
expect("sales updates a lead", (await as(U.unscoped, "UPDATE public.leads SET status = 'contacted'")).affected, 1);
expect("front desk cannot update a lead", (await as(U.frontDesk, "UPDATE public.leads SET status = 'closed'")).affected, 0);
expect("editor manages blog categories", (await as(U.editor, "INSERT INTO public.blog_category (slug, label) VALUES ('t1', 'T1')")).ok, true);
expect("sales cannot manage blog categories", (await as(U.unscoped, "INSERT INTO public.blog_category (slug, label) VALUES ('t2', 'T2')")).ok, false);
expect("staff see only their own staff row", (await as(U.cityMgr, "SELECT count(*)::int n FROM public.admin_users")).rows[0].n, 1);
expect("owner sees every staff row", (await as(U.owner, "SELECT count(*)::int n FROM public.admin_users")).rows[0].n, 6);

// Legal entities and GST registrations
expect(
  "owner adds a legal entity and GST registration",
  (await as(U.owner, `WITH e AS (INSERT INTO public.legal_entities (name, pan) VALUES ('NeoHub Spaces Pvt Ltd', 'ABCDE1234F') RETURNING id)
     INSERT INTO public.gst_registrations (legal_entity_id, gstin, state) SELECT id, '09ABCDE1234F1Z5', 'Uttar Pradesh' FROM e`)).ok,
  true,
);
expect("GST state code comes from the GSTIN", (await as(U.owner, "SELECT state_code FROM public.gst_registrations")).rows[0]?.state_code, "09");
expect("invalid GSTIN is rejected", (await as(U.owner, `INSERT INTO public.gst_registrations (legal_entity_id, gstin, state) SELECT id, 'BAD', 'UP' FROM public.legal_entities`)).ok, false);
expect("city manager cannot add a legal entity", (await as(U.cityMgr, "INSERT INTO public.legal_entities (name) VALUES ('Other')")).ok, false);
expect("staff can read GST registrations", (await as(U.frontDesk, "SELECT count(*)::int n FROM public.gst_registrations")).rows[0].n, 1);
expect("cities no longer carry a GSTIN column", (await db.query("SELECT count(*)::int n FROM information_schema.columns WHERE table_name = 'cities' AND column_name = 'gstin'")).rows[0].n, 0);

// Inventory allocations
await db.exec(`
  INSERT INTO public.inventory_units (centre_id, kind, code, seats) VALUES
    ('${ids["bhavya-corporate-tower"]}', 'cabin', 'C-1', 6),
    ('${ids["sector-62"]}', 'desk', 'N-1', 1);
`);
const unitId = async (code) => (await db.query(`SELECT id FROM public.inventory_units WHERE code = '${code}'`)).rows[0].id;
const c1 = await unitId("C-1");
const n1 = await unitId("N-1");
const allocate = (unit, from, to) =>
  `INSERT INTO public.inventory_allocations (inventory_unit_id, client_name, seats, starts_on, ends_on) VALUES ('${unit}', 'Acme', 6, '${from}', ${to ? `'${to}'` : "NULL"})`;
expect("centre manager allocates a unit in own centre", (await as(U.centreMgr, allocate(c1, "2027-01-01", "2027-06-30"))).ok, true);
expect("overlapping allocation on the same unit is blocked", (await as(U.centreMgr, allocate(c1, "2027-06-01", null))).ok, false);
expect("back-to-back allocation is allowed", (await as(U.centreMgr, allocate(c1, "2027-07-01", null))).ok, true);
expect("city manager cannot allocate in another city", (await as(U.cityMgr, allocate(n1, "2027-01-01", null))).ok, false);
expect("front desk cannot allocate", (await as(U.frontDesk, allocate(c1, "2028-01-01", null))).ok, false);
expect("front desk reads own-centre allocations", (await as(U.frontDesk, "SELECT count(*)::int n FROM public.inventory_allocations")).rows[0].n, 2);
expect("unit status 'occupied' is no longer allowed", (await as(U.owner, `UPDATE public.inventory_units SET status = 'occupied' WHERE id = '${c1}'`)).ok, false);

// Audit log
expect("audit log records changes", (await as(U.owner, "SELECT count(*)::int n FROM public.audit_log WHERE entity = 'inventory_allocations'")).rows[0].n, 2);
expect("audit log keeps the actor", (await as(U.owner, `SELECT actor FROM public.audit_log WHERE entity = 'inventory_allocations' LIMIT 1`)).rows[0]?.actor, U.centreMgr);
expect("non-owners cannot read the audit log", (await as(U.cityMgr, "SELECT count(*)::int n FROM public.audit_log")).rows[0].n, 0);
expect("nobody can write to the audit log directly", (await as(U.owner, "INSERT INTO public.audit_log (action, entity) VALUES ('x', 'y')")).ok, false);
expect("nobody can delete audit entries", (await as(U.owner, "DELETE FROM public.audit_log")).ok, false);

console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
