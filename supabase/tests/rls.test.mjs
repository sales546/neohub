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

// ── Phases 1–5 ────────────────────────────────────────────────────────────────
const bhavya = ids["bhavya-corporate-tower"];
const s62 = ids["sector-62"];
const portalUser = "00000000-0000-0000-0000-000000000008";
await db.exec(`
  INSERT INTO public.companies (id, legal_name, state_code, centre_id) VALUES
    ('10000000-0000-0000-0000-000000000001', 'Acme Pvt Ltd', '09', '${bhavya}'),
    ('10000000-0000-0000-0000-000000000002', 'Noida Co', '07', '${s62}');
  INSERT INTO auth.users (id, email) VALUES ('${portalUser}', 'client@acme');
  INSERT INTO public.portal_users (user_id, company_id, email, role) VALUES ('${portalUser}', '10000000-0000-0000-0000-000000000001', 'client@acme', 'admin');
`);
const acme = "10000000-0000-0000-0000-000000000001";
const noidaCo = "10000000-0000-0000-0000-000000000002";
expect("centre manager sees only companies in own centre", await count(U.centreMgr, "companies"), 1);
expect("owner sees all companies", await count(U.owner, "companies"), 2);
expect("portal user sees only own company", (await as(portalUser, "SELECT legal_name FROM public.companies")).rows.map((r) => r.legal_name), ["Acme Pvt Ltd"]);
expect("editor cannot read companies", await count(U.editor, "companies"), 0);
expect("centre manager cannot add a company in another city", (await as(U.centreMgr, `INSERT INTO public.companies (legal_name, centre_id) VALUES ('X', '${s62}')`)).ok, false);

const draft = (company, centre, total = 1180) =>
  `INSERT INTO public.invoices (company_id, centre_id, place_of_supply, subtotal, cgst, sgst, total, issue_date)
   VALUES ('${company}', '${centre}', '09', 1000, 90, 90, ${total}, '2026-12-12') RETURNING id`;
const inv1 = (await as(U.owner, draft(acme, bhavya))).rows[0].id;
expect("issuing without a GST registration fails", (await as(U.owner, `SELECT public.issue_invoice('${inv1}')`)).ok, false);
await db.exec(`UPDATE public.centres SET gst_registration_id = (SELECT id FROM public.gst_registrations LIMIT 1) WHERE id = '${bhavya}';
  UPDATE public.invoices SET gst_registration_id = (SELECT id FROM public.gst_registrations LIMIT 1) WHERE id = '${inv1}';`);
expect("portal user cannot see draft invoices", await count(portalUser, "invoices"), 0);
expect("finance-less centre manager cannot issue", (await as(U.centreMgr, `SELECT public.issue_invoice('${inv1}')`)).ok, false);
expect("owner issues with a gap-free number", (await as(U.owner, `SELECT public.issue_invoice('${inv1}') n`)).rows?.[0]?.n, "NH/26-27/0001");
const inv2 = (await as(U.owner, draft(acme, bhavya))).rows[0].id;
await db.exec(`UPDATE public.invoices SET gst_registration_id = (SELECT id FROM public.gst_registrations LIMIT 1) WHERE id = '${inv2}'`);
expect("next invoice takes the next number", (await as(U.owner, `SELECT public.issue_invoice('${inv2}') n`)).rows?.[0]?.n, "NH/26-27/0002");
expect("issued invoice amounts are frozen", (await as(U.owner, `UPDATE public.invoices SET total = 1 WHERE id = '${inv1}'`)).ok, false);
expect("invoice cannot be marked paid by hand", (await as(U.owner, `UPDATE public.invoices SET status = 'paid' WHERE id = '${inv1}'`)).ok, false);
expect("lines of issued invoices are locked", (await as(U.owner, `INSERT INTO public.invoice_lines (invoice_id, description, rate, amount) VALUES ('${inv1}', 'x', 1, 1)`)).ok, false);
expect("portal user sees issued invoices", await count(portalUser, "invoices"), 2);
expect("front desk cannot read invoices", await count(U.frontDesk, "invoices"), 0);
expect("partial payment with TDS", (await as(U.owner, `INSERT INTO public.payments (invoice_id, amount, tds_amount) VALUES ('${inv1}', 1000, 100)`)).ok, true);
expect("invoice is partially paid", (await as(U.owner, `SELECT status, amount_paid::float, tds_amount::float FROM public.invoices WHERE id = '${inv1}'`)).rows[0], { status: "partially_paid", amount_paid: 1000, tds_amount: 100 });
await as(U.owner, `INSERT INTO public.payments (invoice_id, amount) VALUES ('${inv1}', 80)`);
expect("balance cleared marks it paid", (await as(U.owner, `SELECT status FROM public.invoices WHERE id = '${inv1}'`)).rows[0].status, "paid");
expect("credit note gets its own series", (await as(U.owner, `SELECT public.issue_credit_note('${inv2}', 100, 18, 'Downtime') n`)).rows?.[0]?.n, "CN/26-27/0001");
expect("credit note above balance is refused", (await as(U.owner, `SELECT public.issue_credit_note('${inv2}', 5000, 0, 'x')`)).ok, false);
expect("credit note reduces the balance", (await as(U.owner, `SELECT status, credited_amount::float c FROM public.invoices WHERE id = '${inv2}'`)).rows[0], { status: "partially_paid", c: 118 });
expect("payments on drafts are refused", (await as(U.owner, `WITH d AS (${draft(acme, bhavya)}) INSERT INTO public.payments (invoice_id, amount) SELECT id, 10 FROM d`)).ok, false);

// Helpdesk and portal
expect("client raises a portal ticket", (await as(portalUser, `INSERT INTO public.tickets (centre_id, company_id, subject, source) VALUES ('${bhavya}', '${acme}', 'AC not cooling', 'portal')`)).ok, true);
expect("client cannot raise a ticket for another company", (await as(portalUser, `INSERT INTO public.tickets (centre_id, company_id, subject, source) VALUES ('${s62}', '${noidaCo}', 'x', 'portal')`)).ok, false);
const ticket = (await db.query("SELECT id FROM public.tickets LIMIT 1")).rows[0].id;
expect("client cannot raise own ticket priority", (await as(portalUser, `UPDATE public.tickets SET priority = 'urgent' WHERE id = '${ticket}'`)).ok, false);
await as(U.frontDesk, `INSERT INTO public.ticket_events (ticket_id, body, internal) VALUES ('${ticket}', 'internal note', true), ('${ticket}', 'On it', false)`);
expect("front desk sees both ticket events", await count(U.frontDesk, "ticket_events"), 2);
expect("client sees only public ticket events", await count(portalUser, "ticket_events"), 1);
expect("client cannot post as staff", (await as(portalUser, `INSERT INTO public.ticket_events (ticket_id, body, author_kind) VALUES ('${ticket}', 'x', 'staff')`)).ok, false);
expect("Noida city scope cannot see Lucknow tickets", await count(U.unscoped, "tickets"), 0);

// HR privacy
await db.exec(`INSERT INTO public.employees (id, name, centre_id, user_id) VALUES ('20000000-0000-0000-0000-000000000001', 'Ravi', '${bhavya}', '${U.frontDesk}');
  INSERT INTO public.employee_private (employee_id, monthly_salary) VALUES ('20000000-0000-0000-0000-000000000001', 25000);`);
expect("centre manager sees roster employees in scope", await count(U.centreMgr, "employees"), 1);
expect("centre manager cannot read salaries", await count(U.centreMgr, "employee_private"), 0);
expect("employee cannot read own salary row", await count(U.frontDesk, "employee_private"), 0);
expect("employee checks in", (await as(U.frontDesk, `INSERT INTO public.attendance (employee_id, centre_id, day) VALUES ('20000000-0000-0000-0000-000000000001', '${bhavya}', '2026-12-12')`)).ok, true);
expect("employee cannot mark attendance as manual", (await as(U.frontDesk, `INSERT INTO public.attendance (employee_id, day, method) VALUES ('20000000-0000-0000-0000-000000000001', '2026-12-13', 'manual')`)).ok, false);

// Bookings and quotes
await db.exec(`INSERT INTO public.inventory_units (centre_id, kind, code, seats) VALUES ('${bhavya}', 'meeting_room', 'MR-1', 8)`);
const mr = await unitId("MR-1");
const book = (from, to, who = "") => `INSERT INTO public.bookings (centre_id, inventory_unit_id, company_id, starts_at, ends_at) VALUES ('${bhavya}', '${mr}', ${who ? `'${who}'` : "NULL"}, '${from}', '${to}')`;
expect("front desk books a room", (await as(U.frontDesk, book("2027-01-05 10:00+05:30", "2027-01-05 11:00+05:30"))).ok, true);
expect("double booking is blocked", (await as(U.frontDesk, book("2027-01-05 10:30+05:30", "2027-01-05 11:30+05:30"))).ok, false);
expect("client books a room at own centre", (await as(portalUser, book("2027-01-05 11:00+05:30", "2027-01-05 12:00+05:30", acme))).ok, true);
expect("client sees the meeting room", (await as(portalUser, "SELECT code FROM public.inventory_units")).rows.map((r) => r.code), ["MR-1"]);
const quote = (pct, status) => `INSERT INTO public.quotes (centre_id, client_name, discount_pct, status) VALUES ('${bhavya}', 'Acme', ${pct}, '${status}')`;
expect("big discount cannot be sent unapproved", (await as(U.centreMgr, quote(25, "sent"))).ok, false);
expect("big discount can wait for approval", (await as(U.centreMgr, quote(25, "pending_approval"))).ok, true);
expect("centre manager cannot approve discounts", (await as(U.centreMgr, `UPDATE public.quotes SET approved_by = '${U.centreMgr}', status = 'approved'`)).ok, false);
expect("city manager approves the discount", (await as(U.cityMgr, `UPDATE public.quotes SET approved_by = '${U.cityMgr}', status = 'approved'`)).ok, true);
expect("money tables are audited", (await as(U.owner, "SELECT count(*)::int n FROM public.audit_log WHERE entity IN ('invoices', 'payments', 'credit_notes')")).rows[0].n > 5, true);

console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
