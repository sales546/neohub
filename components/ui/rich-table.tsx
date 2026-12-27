import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import ReadyDataTable from "@/components/ui/ready-data-table";
import { sortValues } from "@/lib/cell-value";

interface Part {
  children?: ReactNode;
  className?: string;
}

// Only read by Table below, never drawn themselves.
export const TableHeader = (_: Part) => null;
export const TableBody = (_: Part) => null;
export const TableRow = (_: Part) => null;
/** Without a title, or with `plain`, the column is for buttons: no sorting, search or CSV. */
export const TableHead = (_: Part & { plain?: boolean }) => null;
/** `text` says in words what the cell shows, when it cannot be read from its contents. `sort` is what to sort by, such as the full date. */
export const TableCell = (_: Part & { text?: string; sort?: string | number }) => null;

type Props = Part & { plain?: boolean; text?: string; sort?: string | number; status?: string };

const parts = (nodes: ReactNode): ReactElement<Props>[] =>
  Children.toArray(nodes).flatMap((n) => (!isValidElement<Props>(n) ? [] : n.type === Fragment ? parts(n.props.children) : [n]));

const words = (n: ReactNode): string => {
  if (typeof n === "string" || typeof n === "number") return String(n);
  if (Array.isArray(n)) return n.map(words).join("");
  if (!isValidElement<Props>(n)) return "";
  if (n.type === "form" || n.type === "input") return "";
  const inner = n.props.children === undefined ? (n.props.status ?? "") : words(n.props.children);
  // blocks inside a cell are separate words
  return n.type === "div" || n.type === "p" || n.type === "br" ? ` ${inner} ` : inner;
};
const tidy = (n: ReactNode) => words(n).replace(/\s+/g, " ").trim();

const dress = (cell?: ReactElement<Props>) => (cell?.props.className ? <div className={cell.props.className}>{cell.props.children}</div> : cell?.props.children);

export function Table({ children, name = "table", empty, className }: Part & { /** Name of the CSV file, without the ending. */ name?: string; empty?: string }) {
  const [head, body] = [TableHeader, TableBody].map((type) => parts(children).filter((p) => p.type === type).flatMap((p) => parts(p.props.children)));
  // a page may wrap its rows in a small component of its own
  const open = (row: ReactElement<Props>): ReactElement<Props> => (row.type === TableRow || typeof row.type !== "function" ? row : open((row.type as (p: Props) => ReactElement<Props>)(row.props)));
  const rows = body.map((row) => ({ id: String(row.key), cells: parts(open(row).props.children) }));
  const columns = parts(head[0]?.props.children).map((th, i) => {
    const header = tidy(th.props.children);
    const plain = th.props.plain || !header;
    const texts = rows.map((r) => r.cells[i]?.props.text ?? tidy(r.cells[i]?.props.children));
    const given = rows.map((r) => r.cells[i]?.props.sort);
    const sort = given.some((v) => v !== undefined) ? given.map((v) => v ?? "") : sortValues(texts);
    const kinds = new Set(texts).size;
    // worth a filter: a handful of values that repeat, such as a status or a centre
    const filter = !plain && typeof sort[0] === "string" && given[0] === undefined && kinds > 1 && kinds <= 12 && kinds * 2 <= texts.length;
    return { texts, sort, show: { header, plain, filter, align: th.props.className?.includes("text-right") ? ("right" as const) : undefined } };
  });
  return (
    <div data-slot="rich-table">
      <ReadyDataTable
        name={name}
        empty={empty}
        className={className}
        columns={columns.map((c) => c.show)}
        rows={rows.map((r, n) => ({
          id: r.id,
          cells: columns.map((c, i) => ({ show: dress(r.cells[i]), text: c.texts[n], sort: c.sort[n] })),
        }))}
      />
    </div>
  );
}
