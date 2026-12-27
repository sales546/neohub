export interface Sort {
  key: string;
  dir: "asc" | "desc";
}

/** How the reader has set up a table. Plain data, so it can be saved. */
export interface TableView {
  /** Picked values per column. */
  filters: Record<string, string[]>;
  sort: Sort[];
  hidden: string[];
  group: string | null;
  /** Rows per page; 0 shows them all. */
  size: number;
  dense: boolean;
}

export const DEFAULT_VIEW: TableView = { filters: {}, sort: [], hidden: [], group: null, size: 10, dense: false };

/** True when the row matches at least one picked value of every filter in use. `except` leaves one filter out, for its own counts. */
export const passes = <T>(row: T, picked: TableView["filters"], tests: Record<string, (row: T, value: string) => boolean>, except?: string) =>
  Object.entries(picked).every(([key, values]) => key === except || !values.length || !tests[key] || values.some((v) => tests[key](row, v)));

/** Sorts by the first column, then the next one for rows that tie. */
export const sortRows = <T extends object>(rows: T[], sorts: Sort[]) =>
  [...rows].sort((a, b) => {
    for (const { key, dir } of sorts) {
      const x = a[key as keyof T];
      const y = b[key as keyof T];
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true });
      if (c) return dir === "asc" ? c : -c;
    }
    return 0;
  });

/** Up, then down, then off. `add` keeps the other sorted columns. */
export function nextSort(sorts: Sort[], key: string, add: boolean): Sort[] {
  const now = sorts.find((s) => s.key === key);
  const next: Sort[] = !now ? [{ key, dir: "asc" }] : now.dir === "asc" ? [{ key, dir: "desc" }] : [];
  if (!add) return next;
  return now ? sorts.flatMap((s) => (s.key === key ? next : [s])) : [...sorts, ...next];
}
