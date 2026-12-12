import { inr } from "@/lib/billing";
import { REPORT_COLUMNS } from "@/lib/admin/reports";

const fmt = (col, r) => (typeof col[2] === "function" ? col[2](r) : col[2] === "inr" ? inr(r[col[0]]) : r[col[0]]);
const sum = (rows, key) => rows.reduce((s, r) => s + (Number(r[key]) || 0), 0);

/** Plain table so it prints cleanly in the board pack as well as on screen. */
export default function ReportTable({ rows }) {
  return (
    <table className="w-full border-collapse text-sm">
      <thead><tr className="border-b text-left">{[["", "Centre"], ...REPORT_COLUMNS].map((c) => <th key={c[1]} className="px-2 py-2 font-medium">{c[1]}</th>)}</tr></thead>
      <tbody>
        {rows.map((r) => <tr key={r.id} className="border-b">{<td className="px-2 py-2 font-medium">{r.name}</td>}{REPORT_COLUMNS.map((c) => <td key={c[0]} className="px-2 py-2 tabular-nums">{fmt(c, r)}</td>)}</tr>)}
        <tr className="font-semibold">
          <td className="px-2 py-2">Total</td>
          {REPORT_COLUMNS.map((c) => <td key={c[0]} className="px-2 py-2 tabular-nums">{["occupancy", "csat"].includes(c[0]) ? "" : c[2] === "inr" ? inr(sum(rows, c[0])) : sum(rows, c[0])}</td>)}
        </tr>
      </tbody>
    </table>
  );
}
