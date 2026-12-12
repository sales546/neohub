import assert from "node:assert/strict";
import { ageingBucket, contractLines, escalatedRate, gstSplit, invoiceTotals, prorate, rupeesInWords } from "../lib/billing";
import { addBusinessMinutes, slaState } from "../lib/sla";
import { occupancy } from "../lib/admin/inventory";
import { distanceM, overlapDays, payroll } from "../lib/admin/hr";

let n = 0;
const t = (name: string, fn: () => void) => {
  fn();
  n++;
  console.log("PASS ", name);
};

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
console.log(`\n${n} unit tests passed`);
