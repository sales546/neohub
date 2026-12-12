// Billing maths: proration, escalation, GST split, totals, ageing. Pure functions, covered by tests/unit.test.ts.

export const GST_STATES: Record<string, string> = {
  "01": "Jammu and Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh", "05": "Uttarakhand",
  "06": "Haryana", "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh", "10": "Bihar", "11": "Sikkim",
  "12": "Arunachal Pradesh", "13": "Nagaland", "14": "Manipur", "15": "Mizoram", "16": "Tripura", "17": "Meghalaya",
  "18": "Assam", "19": "West Bengal", "20": "Jharkhand", "21": "Odisha", "22": "Chhattisgarh", "23": "Madhya Pradesh",
  "24": "Gujarat", "26": "Dadra and Nagar Haveli and Daman and Diu", "27": "Maharashtra", "29": "Karnataka", "30": "Goa",
  "31": "Lakshadweep", "32": "Kerala", "33": "Tamil Nadu", "34": "Puducherry", "35": "Andaman and Nicobar Islands",
  "36": "Telangana", "37": "Andhra Pradesh", "38": "Ladakh", "97": "Other Territory",
};

export const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const DAY = 86_400_000;
const toDate = (s: string) => new Date(`${s}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);
const daysBetween = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / DAY);

/** "2027-02" -> first and last day of that month. */
export function monthPeriod(month: string) {
  const [y, m] = month.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1));
  const end = new Date(Date.UTC(y, m, 0));
  return { start: iso(start), end: iso(end), days: end.getUTCDate() };
}

/** Monthly rate after yearly escalation: +pct for every full year completed by `on`. */
export function escalatedRate(rate: number, startsOn: string, on: string, pct: number) {
  if (!pct) return r2(rate);
  const s = toDate(startsOn);
  const d = toDate(on);
  let years = d.getUTCFullYear() - s.getUTCFullYear();
  if (d.getUTCMonth() < s.getUTCMonth() || (d.getUTCMonth() === s.getUTCMonth() && d.getUTCDate() < s.getUTCDate())) years--;
  return r2(rate * Math.pow(1 + pct / 100, Math.max(0, years)));
}

/** Amount for the days a contract is active inside a calendar month (inclusive dates). */
export function prorate(monthlyRate: number, month: string, activeFrom: string, activeTo: string | null) {
  const p = monthPeriod(month);
  const from = activeFrom > p.start ? activeFrom : p.start;
  const to = activeTo && activeTo < p.end ? activeTo : p.end;
  if (to < from) return { amount: 0, days: 0, from, to, full: false };
  const days = daysBetween(from, to) + 1;
  const full = days === p.days;
  return { amount: full ? r2(monthlyRate) : r2((monthlyRate * days) / p.days), days, from, to, full };
}

/** Same state as the supplier GSTIN -> CGST + SGST, otherwise IGST. */
export function gstSplit(taxable: number, ratePct: number, supplierState: string | null, placeOfSupply: string) {
  const tax = r2((taxable * ratePct) / 100);
  if (supplierState && supplierState === placeOfSupply) {
    const half = r2(tax / 2);
    return { cgst: half, sgst: r2(tax - half), igst: 0 };
  }
  return { cgst: 0, sgst: 0, igst: tax };
}

export type Line = { description: string; quantity: number; rate: number; amount?: number; sac?: string | null; taxable?: boolean };

const lineAmount = (l: Line) => l.amount ?? r2(l.quantity * l.rate);

/** Totals rounded to the rupee with a visible round-off. Non-taxable lines (deposits) carry no GST. */
export function invoiceTotals(lines: Line[], ratePct: number, supplierState: string | null, placeOfSupply: string) {
  const subtotal = r2(lines.filter((l) => l.taxable !== false).reduce((sum, l) => sum + lineAmount(l), 0));
  const non_taxable = r2(lines.filter((l) => l.taxable === false).reduce((sum, l) => sum + lineAmount(l), 0));
  const { cgst, sgst, igst } = gstSplit(subtotal, ratePct, supplierState, placeOfSupply);
  const exact = r2(subtotal + non_taxable + cgst + sgst + igst);
  const total = Math.round(exact);
  return { subtotal, non_taxable, cgst, sgst, igst, round_off: r2(total - exact), total };
}

export type ContractForBilling = {
  plan: string;
  seats: number;
  monthly_rate: number;
  starts_on: string;
  ends_on: string | null;
  escalation_pct: number;
};

/** Invoice lines for one contract and one month; empty when the contract isn't active that month. */
export function contractLines(c: ContractForBilling, month: string, sac: string): Line[] {
  const p = monthPeriod(month);
  const rate = escalatedRate(Number(c.monthly_rate), c.starts_on, p.start > c.starts_on ? p.start : c.starts_on, Number(c.escalation_pct));
  const part = prorate(rate, month, c.starts_on, c.ends_on);
  if (!part.amount) return [];
  const label = `${c.plan.replace("_", " ")} · ${c.seats} seat${c.seats === 1 ? "" : "s"}`;
  const description = part.full ? `${label} · ${month}` : `${label} · ${part.from} to ${part.to} (${part.days} of ${p.days} days)`;
  return [{ description, quantity: 1, rate: part.amount, amount: part.amount, sac }];
}

export function ageingBucket(dueDate: string | null, today: string) {
  if (!dueDate || dueDate >= today) return "current";
  const late = daysBetween(dueDate, today);
  if (late <= 30) return "1-30";
  if (late <= 60) return "31-60";
  if (late <= 90) return "61-90";
  return "90+";
}

export const balanceOf = (inv: { total: number; amount_paid: number; tds_amount: number; credited_amount: number }) =>
  r2(Number(inv.total) - Number(inv.amount_paid) - Number(inv.tds_amount) - Number(inv.credited_amount));

export const addDays = (day: string, n: number) => iso(new Date(toDate(day).getTime() + n * DAY));

export const inr = (value: number | string | null | undefined) =>
  value == null || value === ""
    ? "—"
    : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value));

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const two = (n: number) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ""}`);
const three = (n: number) => [n >= 100 ? `${ONES[Math.floor(n / 100)]} Hundred` : "", two(n % 100)].filter(Boolean).join(" ");

/** Indian-system amount in words for invoices: 145700 -> "One Lakh Forty Five Thousand Seven Hundred Rupees Only". */
export function rupeesInWords(amount: number) {
  let n = Math.round(amount);
  if (n === 0) return "Zero Rupees Only";
  const parts: string[] = [];
  for (const [size, name] of [[10_000_000, "Crore"], [100_000, "Lakh"], [1000, "Thousand"]] as const) {
    if (n >= size) {
      parts.push(`${n >= size * 100 && name === "Crore" ? rupeesInWords(Math.floor(n / size)).replace(" Rupees Only", "") : two(Math.floor(n / size))} ${name}`);
      n %= size;
    }
  }
  if (n) parts.push(three(n));
  return `${parts.join(" ")} Rupees Only`;
}
