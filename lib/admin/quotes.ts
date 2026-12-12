import { r2 } from "@/lib/billing";

export type QuoteItem = { description: string; unit_id?: string | null; seats: number; rate: number };

export function quoteTotals(items: QuoteItem[], discountPct: number, gstRate: number) {
  const subtotal = r2(items.reduce((s, i) => s + Number(i.rate || 0), 0));
  const discount = r2((subtotal * Number(discountPct || 0)) / 100);
  const taxable = r2(subtotal - discount);
  const gst = r2((taxable * gstRate) / 100);
  return { subtotal, discount, taxable, gst, total: r2(taxable + gst) };
}
