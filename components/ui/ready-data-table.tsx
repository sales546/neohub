"use client";

/** The rich table for pages rendered on the server: hand it ready-made cells and it adds search, sort, filters, columns and CSV. */
import { useMemo, useState, type ReactNode } from "react";
import SortableDataTable, { type Column } from "@/components/ui/sortable-data-table";
import { DEFAULT_VIEW } from "@/lib/table";
import { cn } from "@/lib/utils";

export interface ReadyColumn {
  header: string;
  align?: "right";
  /** Offers the values found in this column as a filter, and lets the reader group by it. */
  filter?: boolean;
  /** For a column of buttons: no sorting, no search, not in the CSV. */
  plain?: boolean;
}

export interface ReadyCell {
  /** What the reader sees. */
  show: ReactNode;
  /** The same in words, for search, filters and CSV. */
  text: string;
  /** What to sort by, when the text would sort wrongly (dates, amounts). */
  sort?: string | number;
}

export interface ReadyRow {
  id: string;
  cells: ReadyCell[];
}

type Row = { id: string; cells: ReadyCell[] } & Record<`c${number}`, string | number>;

export default function ReadyDataTable({ columns, rows, name, empty = "Nothing here yet.", className }: { columns: ReadyColumn[]; rows: ReadyRow[]; /** Name of the CSV file, without the ending. */ name: string; empty?: string; className?: string }) {
  const [view, setView] = useState(DEFAULT_VIEW);
  const [search, setSearch] = useState("");
  const data = useMemo(() => rows.map((r) => ({ ...r, ...Object.fromEntries(r.cells.map((c, i) => [`c${i}`, c.sort ?? c.text])) }) as Row), [rows]);
  const cols = useMemo(
    () =>
      columns.map((c, i): Column<Row> => {
        const values = c.filter ? [...new Set(rows.map((r) => r.cells[i].text))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) : [];
        return {
          key: `c${i}`,
          header: c.header,
          align: c.align,
          sortable: c.plain ? false : undefined,
          text: c.plain ? undefined : (r) => r.cells[i].text,
          render: (r) => r.cells[i].show,
          // one value is nothing to choose from
          ...(values.length > 1 ? { groupable: true, filter: { mode: "multi" as const, options: values.map((v) => ({ value: v, label: v })), test: (r: Row, v: string) => r.cells[i].text === v } } : {}),
        };
      }),
    [columns, rows],
  );
  if (!rows.length) return <p className={cn("rounded-[20px] bg-card px-5 py-12 text-center text-sm text-muted-foreground shadow-[var(--fy-shadow)]", className)}>{empty}</p>;
  return (
    <SortableDataTable
      className={cn("max-w-none rounded-[20px] shadow-[var(--fy-shadow)]", className)}
      rows={data}
      columns={cols}
      view={view}
      onViewChange={setView}
      search={search}
      onSearchChange={setSearch}
      rowLabel={(r) => r.cells[0].text}
      fileName={name}
    />
  );
}
