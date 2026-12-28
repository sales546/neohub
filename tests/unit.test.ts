import assert from "node:assert/strict";
import { ageingBucket, contractLines, escalatedRate, gstSplit, invoiceTotals, prorate, rupeesInWords } from "../lib/billing";
import { addBusinessMinutes, slaState } from "../lib/sla";
import { occupancy } from "../lib/admin/inventory";
import { distanceM, overlapDays, payroll } from "../lib/admin/hr";
import { checkAdmin } from "../lib/admin";
import { REVIEW_TOPICS, REVIEW_USES, randomWording, reviewDraft, reword } from "../lib/reviews";

let n = 0;
const t = (name: string, fn: () => void) => {
  fn();
  n++;
  console.log("PASS ", name);
};

t("a review draft says only what was picked, good and bad", () => {
  assert.equal(reviewDraft("Experion", "", [], [], 5), "");
  assert.equal(reviewDraft("Experion", "Desk", ["Wi-Fi", "Staff", "Location"], ["Parking"], 0),
    "I use a coworking desk at NeoHub Experion in Gomti Nagar. The Wi-Fi is fast, the staff are helpful and it is easy to reach. The parking could be better.");
});
t("the same picks read differently, and every wording keeps every pick", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 500; i++) {
    const w = randomWording();
    const draft = reviewDraft("Experion", "Desk", ["Wi-Fi", "Staff", "Location"], ["Parking"], w);
    seen.add(draft);
    assert.match(draft, /NeoHub.*Experion/);
    assert.match(draft, /parking/);
    for (const name of ["Wi-Fi", "Staff", "Location"]) {
      const ways = REVIEW_TOPICS.find(([t]) => t === name)![2];
      assert.ok(ways.some((x) => draft.toLowerCase().includes(x.toLowerCase())), `${name}: ${draft}`);
    }
    assert.doesNotMatch(draft, /undefined|NaN/);
  }
  assert.ok(seen.size > 200, `only ${seen.size} versions`);
});
t("Reword always changes the text", () => {
  for (const [use] of REVIEW_USES) for (let i = 0; i < 100; i++) {
    const w = randomWording();
    assert.notEqual(reviewDraft("Bhavya", use, [], [], reword(w)), reviewDraft("Bhavya", use, [], [], w));
  }
});
t("full month is not prorated", () => assert.equal(prorate(30000, "2027-02", "2026-11-01", null).amount, 30000));
t("mid-month join is prorated by days", () => assert.equal(prorate(31000, "2027-01", "2027-01-17", null).amount, 15000));
t("mid-month exit is prorated", () => assert.equal(prorate(30000, "2027-04", "2026-01-01", "2027-04-10").amount, 10000));
t("not active that month", () => assert.equal(prorate(30000, "2027-04", "2027-05-01", null).amount, 0));
t("escalation applies per completed year", () => {
  assert.equal(escalatedRate(10000, "2025-06-15", "2026-06-14", 5), 10000);
  assert.equal(escalatedRate(10000, "2025-06-15", "2026-06-15", 5), 10500);
  assert.equal(escalatedRate(10000, "2025-06-15", "2027-07-01", 5), 11025);
});
t("same state splits CGST and SGST", () => assert.deepEqual(gstSplit(1000, 18, "09", "09"), { cgst: 90, sgst: 90, igst: 0 }));
t("other state is IGST", () => assert.deepEqual(gstSplit(1000, 18, "09", "07"), { cgst: 0, sgst: 0, igst: 180 }));
t("odd paise split keeps the total", () => {
  const s = gstSplit(1000.05, 18, "09", "09");
  assert.equal(Math.round((s.cgst + s.sgst) * 100), Math.round(1000.05 * 18));
});
t("totals round to the rupee with round-off", () =>
  assert.deepEqual(invoiceTotals([{ description: "x", quantity: 1, rate: 1234.56 }], 18, "09", "09"), {
    subtotal: 1234.56, non_taxable: 0, cgst: 111.11, sgst: 111.11, igst: 0, round_off: 0.22, total: 1457,
  }));
t("deposit lines carry no GST", () =>
  assert.deepEqual(invoiceTotals([{ description: "rent", quantity: 1, rate: 10000 }, { description: "deposit", quantity: 1, rate: 20000, taxable: false }], 18, "09", "07"), {
    subtotal: 10000, non_taxable: 20000, cgst: 0, sgst: 0, igst: 1800, round_off: 0, total: 31800,
  }));
t("contract lines prorate the joining month", () => {
  const lines = contractLines({ plan: "cabin", seats: 4, monthly_rate: 31000, starts_on: "2027-01-17", ends_on: null, escalation_pct: 0 }, "2027-01", "997212");
  assert.equal(lines.length, 1);
  assert.equal(lines[0].amount, 15000);
});
t("ageing buckets", () => {
  assert.equal(ageingBucket("2027-01-10", "2027-01-05"), "current");
  assert.equal(ageingBucket("2027-01-01", "2027-01-31"), "1-30");
  assert.equal(ageingBucket("2027-01-01", "2027-03-15"), "61-90");
  assert.equal(ageingBucket("2026-01-01", "2027-03-15"), "90+");
});
t("24h centre counts every minute", () =>
  assert.equal(addBusinessMinutes(new Date("2027-01-05T22:00:00+05:30"), 60, { is24h: true }).toISOString(), new Date("2027-01-05T23:00:00+05:30").toISOString()));
t("after-hours ticket starts next morning", () =>
  assert.equal(addBusinessMinutes(new Date("2027-01-05T22:00:00+05:30"), 60, { is24h: false, opensAt: "09:00", closesAt: "21:00" }).toISOString(), new Date("2027-01-06T10:00:00+05:30").toISOString()));
t("SLA carries over closing time", () =>
  assert.equal(addBusinessMinutes(new Date("2027-01-05T20:30:00+05:30"), 60, { is24h: false, opensAt: "09:00", closesAt: "21:00" }).toISOString(), new Date("2027-01-06T09:30:00+05:30").toISOString()));
t("SLA states", () => {
  const start = "2027-01-05T10:00:00Z";
  const due = "2027-01-05T11:00:00Z";
  assert.equal(slaState(due, null, start, new Date("2027-01-05T10:10:00Z")), "ok");
  assert.equal(slaState(due, null, start, new Date("2027-01-05T10:50:00Z")), "warning");
  assert.equal(slaState(due, null, start, new Date("2027-01-05T11:01:00Z")), "breached");
  assert.equal(slaState(due, "2027-01-05T10:59:00Z", start), "met");
});
t("occupancy counts only live allocations", () => {
  const units = [{ id: "d1", kind: "desk", seats: 1, status: "available" }, { id: "c1", kind: "cabin", seats: 6, status: "available" }];
  const r = occupancy(units, [{ inventory_unit_id: "c1", seats: 6, starts_on: "2027-01-01", ends_on: null, status: "active" }], "2027-02-01");
  assert.deepEqual(r, { total: 7, taken: 6, percent: 86 });
});
t("amount in words, Indian system", () => {
  assert.equal(rupeesInWords(145700), "One Lakh Forty Five Thousand Seven Hundred Rupees Only");
  assert.equal(rupeesInWords(21240), "Twenty One Thousand Two Hundred Forty Rupees Only");
  assert.equal(rupeesInWords(10000000), "One Crore Rupees Only");
});
t("geofence distance is in metres", () => assert.ok(Math.abs(distanceM({ lat: 26.85, lng: 80.95 }, { lat: 26.851, lng: 80.95 }) - 111) < 2));
t("leave overlap is clipped to the month", () => {
  assert.equal(overlapDays("2027-01", "2026-12-30", "2027-01-02"), 2);
  assert.equal(overlapDays("2027-02", "2027-01-01", "2027-01-31"), 0);
});
t("payroll docks loss-of-pay days", () => assert.deepEqual(payroll({ salary: 31000, month: "2027-01", unpaidLeaveDays: 2, absentRosteredDays: 1 }), { days: 31, lop: 3, payable: 28000 }));

/** A stand-in Supabase client: what each check answers, and whether anyone was signed out. */
function fakeClient(auth: object, tables: Record<string, object> = {}, claimed = "u1") {
  const access_token = `x.${Buffer.from(JSON.stringify({ sub: claimed })).toString("base64url")}.x`;
  const fake = {
    signedOut: false,
    auth: { getSession: async () => ({ data: { session: { access_token } } }), getUser: async () => auth, signOut: async () => { fake.signedOut = true; } },
    from: (name: string) => {
      const answer = Promise.resolve(tables[name] ?? { data: null, error: null });
      const query = { select: () => query, eq: () => query, maybeSingle: () => answer, then: answer.then.bind(answer) };
      return query;
    },
  };
  return fake;
}
const signedIn = { data: { user: { id: "u1" } }, error: null };
const noUser = (status: number) => ({ data: { user: null }, error: { message: "x", status } });
const owner = { data: { user_id: "u1", role: "admin" }, error: null };
const down = { data: null, error: { message: "fetch failed", code: "" } };
const goesToLogin = (e: { digest?: string }) => Boolean(e.digest?.includes("/admin/login"));

async function accessTests() {
  const cases: [string, ReturnType<typeof fakeClient>, RegExp | typeof goesToLogin, boolean][] = [
    ["network failure is not a sign-out", fakeClient(noUser(0)), /Could not check the sign-in/, false],
    ["auth server error is not a sign-out", fakeClient(noUser(503)), /Could not check the sign-in/, false],
    ["no session goes to login", fakeClient(noUser(400)), goesToLogin, false],
    ["failed admin lookup never signs out", fakeClient(signedIn, { admin_users: down }), /Could not check admin access/, false],
    ["failed permission lookup gives no access", fakeClient(signedIn, { admin_users: owner, role_permissions: down }), /Could not check permissions/, false],
    ["a real non-admin is signed out", fakeClient(signedIn, { admin_users: { data: null, error: null } }), goesToLogin, true],
  ];
  for (const [name, client, expected, signedOut] of cases) {
    await assert.rejects(checkAdmin(client as never), expected, name);
    t(name, () => assert.equal(client.signedOut, signedOut));
  }
}

/** The cookie's user id only starts the lookup early; the row used must belong to the confirmed user. */
async function claimTest() {
  const asked: string[] = [];
  const client = fakeClient(signedIn, { role_permissions: { data: [{ role: "admin", permission: "a" }, { role: "desk", permission: "b" }], error: null } }, "someone-else");
  const from = client.from;
  client.from = (name) => {
    if (name !== "admin_users") return from(name);
    const query = { select: () => query, eq: (_: string, id: string) => { asked.push(id); return { maybeSingle: async () => ({ data: { user_id: id, role: id === "u1" ? "desk" : "admin" }, error: null }) }; } };
    return query as never;
  };
  const session = await checkAdmin(client as never);
  t("a forged cookie id never lends its role", () => {
    assert.equal(asked.at(-1), "u1");
    assert.deepEqual(session.permissions, ["b"]);
  });
}

accessTests().then(claimTest).then(() => console.log(`\n${n} unit tests passed`));
