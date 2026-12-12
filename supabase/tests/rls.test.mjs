// Runs every migration in supabase/migrations on an in-memory Postgres and checks row-level security per staff role.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const MIG = process.argv[2] || new URL("../migrations", import.meta.url).pathname;
const db = new PGlite();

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

// Known gap carried from before Phase 0: is_admin() opens leads to every staff role.
expect("[known gap] front desk can read all leads", (await as(U.frontDesk, "SELECT count(*) FROM public.leads")).ok, true);

console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
