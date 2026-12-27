export function sortValues(texts: string[]): (string | number)[] {
  const blank = (t: string) => !t || t === "—";
  for (const read of [amount, date]) {
    const nums = texts.map((t) => (blank(t) ? -Infinity : read(t)));
    if (nums.some((n) => n !== -Infinity) && !nums.some(Number.isNaN)) return nums;
  }
  return texts;
}

const amount = (t: string) => (/^[₹$€£]?\s?-?[\d,]*\.?\d+\s?%?$/.test(t) ? Number(t.replace(/[^\d.-]/g, "")) : NaN);
/** "27 Dec 2026", "27 Dec 2026, 4:05 pm" or "2026-12-27". Needs a year: "12 May" alone cannot be placed. */
const date = (t: string) => (/^(\d{1,2} [A-Z][a-z]{2,8},? \d{4}|\d{4}-\d{2}-\d{2})/.test(t) ? Date.parse(t.replace(/\b(am|pm)\b/i, (m) => m.toUpperCase()).replace("Sept ", "Sep ")) : NaN);
