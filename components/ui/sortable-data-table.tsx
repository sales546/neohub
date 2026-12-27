"use client";

import { Fragment, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Columns3, Download, ListFilter, Search, SlidersHorizontal, X } from "lucide-react";
import CommandActionMenu, { type MenuEntry } from "@/components/ui/command-action-menu";
import InkStrokeCheckbox from "@/components/ui/ink-stroke-checkbox";
import PillPagination from "@/components/ui/pill-pagination";
import PulseLoadingButton from "@/components/ui/pulse-loading-button";
import { downloadCsv } from "@/lib/csv";
import { DEFAULT_VIEW, nextSort, passes, sortRows, type TableView } from "@/lib/table";
import { cn } from "@/lib/utils";

export interface Column<T> {
  key: keyof T & string;
  header: string;
  align?: "left" | "right";
  sortable?: boolean;
  render?: (row: T) => React.ReactNode;
  /** Plain words for the cell: used by search, group titles and the CSV file. Leave out for cells with only buttons. */
  text?: (row: T) => string;
  /** Adds a filter menu. "multi" ticks several values, "single" picks one. */
  filter?: { mode: "multi" | "single"; options: { value: string; label: string }[]; test: (row: T, value: string) => boolean };
  /** Can be picked under "Group by". */
  groupable?: boolean;
}

const SIZES = [10, 25, 50, 0];
const FIELD = "[&>button]:h-10 [&>button]:rounded-xl [&>button]:px-3 [&>button]:shadow-none";

/** The Sortable Data Table with filter menus, filter chips, column and view menus, grouping, bulk actions and CSV export. */
export function SortableDataTable<T extends { id: string | number }>({
  rows,
  columns,
  view,
  onViewChange,
  search,
  onSearchChange,
  bulkActions,
  fileName,
  onExport,
  rowLabel = (row) => `row ${row.id}`,
  className,
}: {
  rows: T[];
  columns: Column<T>[];
  view: TableView;
  onViewChange: (view: TableView) => void;
  search: string;
  onSearchChange: (search: string) => void;
  /** Buttons for the picked rows. */
  bulkActions?: (picked: T[]) => React.ReactNode;
  /** Name of the CSV file, without the ending. */
  fileName: string;
  onExport?: (count: number) => void;
  /** Names a row for screen readers. */
  rowLabel?: (row: T) => string;
  className?: string;
}) {
  const [page, setPage] = useState(0);
  const [picked, setPicked] = useState<Set<T["id"]>>(new Set());
  // rows take their slow entrance once; after a sort, filter or page turn they come in quickly
  const [firstView] = useState(view);
  const settled = view !== firstView || page > 0 || search !== "" || undefined;

  const change = (patch: Partial<TableView>) => {
    setPage(0);
    onViewChange({ ...view, ...patch });
  };
  const setFilter = (key: string, values: string[]) => change({ filters: { ...view.filters, [key]: values } });

  const filterCols = columns.filter((c) => c.filter);
  const shownCols = columns.filter((c) => !view.hidden.includes(c.key));
  const groupCol = columns.find((c) => c.key === view.group);

  const { found, counts } = useMemo(() => {
    const q = search.trim().toLowerCase();
    const tests = Object.fromEntries(columns.flatMap((c) => (c.filter ? [[c.key, c.filter.test]] : [])));
    const hits = q ? rows.filter((r) => columns.some((c) => c.text?.(r).toLowerCase().includes(q))) : rows;
    return {
      found: hits.filter((r) => passes(r, view.filters, tests)),
      // how many rows each choice would give, with the other filters kept on
      counts: Object.fromEntries(
        columns.flatMap((c) => {
          if (!c.filter) return [];
          const base = hits.filter((r) => passes(r, view.filters, tests, c.key));
          return [[c.key, Object.fromEntries(c.filter.options.map((o) => [o.value, base.filter((r) => c.filter!.test(r, o.value)).length]))]];
        }),
      ) as Record<string, Record<string, number>>,
    };
  }, [rows, columns, search, view.filters]);

  const sorted = useMemo(() => {
    const lead = view.group ? [view.sort.find((s) => s.key === view.group) ?? { key: view.group, dir: "asc" as const }] : [];
    return sortRows(found, [...lead, ...view.sort]);
  }, [found, view.sort, view.group]);

  const size = view.size || Math.max(sorted.length, 1);
  const pages = Math.max(1, Math.ceil(sorted.length / size));
  const current = Math.min(page, pages - 1);
  const visible = sorted.slice(current * size, current * size + size);

  // only rows the search and filters still show, so a bulk action never hits a hidden one
  const chosen = sorted.filter((r) => picked.has(r.id));
  const allOnPage = visible.length > 0 && visible.every((r) => picked.has(r.id));

  const chips = filterCols.flatMap((c) => (view.filters[c.key] ?? []).map((value) => ({ c, value, label: c.filter!.options.find((o) => o.value === value)?.label ?? value })));
  const clearFilters = () => {
    onSearchChange("");
    change({ filters: {} });
  };

  const exportRows = () => {
    const out = chosen.length ? chosen : sorted;
    const cols = shownCols.filter((c) => c.text);
    downloadCsv(`${fileName}.csv`, [cols.map((c) => c.header), ...out.map((r) => cols.map((c) => c.text!(r)))]);
    onExport?.(out.length);
  };

  const filterMenu = (c: Column<T>) => {
    const { mode, options } = c.filter!;
    const on = view.filters[c.key] ?? [];
    const rest = options.map((o): MenuEntry => {
      const base = { id: o.value, label: o.label, checked: on.includes(o.value), shortcut: String(counts[c.key][o.value]) };
      return mode === "multi" ? { type: "checkbox", ...base } : { type: "radio", group: c.key, ...base };
    });
    const entries: MenuEntry[] =
      mode === "single"
        ? [{ type: "radio", group: c.key, id: "", label: "Any", checked: !on.length }, ...rest]
        : on.length
          ? [...rest, { type: "separator" }, { type: "item", id: "clear", label: "Clear", icon: X }]
          : rest;
    return (
      <CommandActionMenu
        key={c.key}
        className={cn(FIELD, on.length > 0 && "[&>button]:border-primary")}
        trigger={
          <>
            <ListFilter className="size-4 text-muted-foreground" aria-hidden="true" />
            {c.header}
            {on.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-xs text-primary-foreground tabular-nums">{on.length}</span>}
          </>
        }
        entries={entries}
        onAction={() => setFilter(c.key, [])}
        onEntriesChange={(next) => setFilter(c.key, next.flatMap((e) => ("checked" in e && e.checked && e.id ? [e.id] : [])))}
      />
    );
  };

  const viewEntries: MenuEntry[] = [
    { type: "label", label: "Group by" },
    { type: "radio", group: "group", id: "group:", label: "None", checked: !groupCol },
    ...columns.filter((c) => c.groupable).map((c): MenuEntry => ({ type: "radio", group: "group", id: `group:${c.key}`, label: c.header, checked: view.group === c.key })),
    { type: "separator" },
    { type: "label", label: "Rows per page" },
    ...SIZES.map((n): MenuEntry => ({ type: "radio", group: "size", id: `size:${n}`, label: n ? String(n) : "All", checked: view.size === n })),
    { type: "separator" },
    { type: "checkbox", id: "dense", label: "Compact rows", checked: view.dense },
    { type: "separator" },
    { type: "item", id: "reset", label: "Reset table" },
  ];
  const onView = (next: MenuEntry[]) => {
    const on = next.flatMap((e) => ("checked" in e && e.checked ? [e.id] : []));
    const pick = (group: string) => on.find((id) => id.startsWith(`${group}:`))?.slice(group.length + 1);
    change({ group: pick("group") || null, size: Number(pick("size")), dense: on.includes("dense") });
  };

  const pad = view.dense ? "py-1" : "py-3";

  return (
    <div data-settled={settled} className={cn("w-full max-w-3xl overflow-hidden rounded-2xl border bg-card", className)}>
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        <div className="relative min-w-48 flex-1 max-sm:basis-full">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setPage(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onSearchChange("");
            }}
            placeholder="Search table…"
            aria-label="Search table"
            className="h-10 w-full rounded-xl border bg-background pr-9 pl-9 text-sm outline-none focus:ring-4 focus:ring-ring/15"
          />
          {search && (
            <button type="button" aria-label="Clear search" onClick={() => onSearchChange("")} className="absolute top-1/2 right-1.5 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              <X className="size-4" />
            </button>
          )}
        </div>
        <CommandActionMenu
          className={FIELD}
          trigger={
            <>
              <Columns3 className="size-4 text-muted-foreground" aria-hidden="true" />
              Columns
            </>
          }
          // the first column names the row and the buttons have no text, so both always stay
          entries={columns.slice(1).filter((c) => c.text).map((c) => ({ type: "checkbox", id: c.key, label: c.header, checked: !view.hidden.includes(c.key) }))}
          onEntriesChange={(next) => {
            const hidden = next.flatMap((e) => ("checked" in e && !e.checked ? [e.id] : []));
            change({ hidden, sort: view.sort.filter((s) => !hidden.includes(s.key)) });
          }}
        />
        <CommandActionMenu
          className={FIELD}
          trigger={
            <>
              <SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden="true" />
              View
            </>
          }
          entries={viewEntries}
          onEntriesChange={onView}
          onAction={() => {
            onSearchChange("");
            change(DEFAULT_VIEW);
          }}
        />
        <PulseLoadingButton variant="outline" disabled={!sorted.length} onClick={exportRows} className="px-3">
          <Download /> {chosen.length ? `Export ${chosen.length}` : "Export"}
        </PulseLoadingButton>
        {filterCols.length > 0 && (
          <div role="group" aria-label="Filters" className="fy-noscroll -m-1 flex min-w-0 basis-full gap-2 p-1 max-sm:overflow-x-auto sm:flex-wrap [&>*]:flex-none">
            {filterCols.map(filterMenu)}
          </div>
        )}
      </div>

      {chips.length > 0 && (
        <div role="group" aria-label="Filters in use" className="flex flex-wrap items-center gap-1.5 border-b px-3 py-2">
          {chips.map(({ c, value, label }) => (
            <button
              key={`${c.key}:${value}`}
              type="button"
              aria-label={`Remove filter ${c.header}: ${label}`}
              onClick={() => setFilter(c.key, view.filters[c.key].filter((v) => v !== value))}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-foreground bg-foreground px-3 text-xs font-medium text-background transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {c.header}: {label}
              <X className="size-3" aria-hidden="true" />
            </button>
          ))}
          <PulseLoadingButton variant="ghost" size="sm" onClick={clearFilters}>
            Clear all
          </PulseLoadingButton>
        </div>
      )}

      {chosen.length > 0 && (
        <div role="group" aria-label="Actions for the selected rows" className="flex flex-wrap items-center gap-2 border-b bg-accent px-3 py-2">
          <span className="px-1 text-sm font-medium">{chosen.length} selected</span>
          {allOnPage && chosen.length < sorted.length && (
            <PulseLoadingButton variant="ghost" size="sm" onClick={() => setPicked(new Set(sorted.map((r) => r.id)))}>
              Select all {sorted.length}
            </PulseLoadingButton>
          )}
          {bulkActions?.(chosen)}
          <PulseLoadingButton variant="ghost" size="sm" onClick={() => setPicked(new Set())}>
            Clear selection
          </PulseLoadingButton>
        </div>
      )}

      {/* relative: keeps the hidden labels inside the scroll area, so they cannot widen the page */}
      <div className="relative max-h-[75dvh] overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-muted text-left text-xs text-muted-foreground">
            <tr>
              <th className="w-10 px-4 py-2.5">
                <InkStrokeCheckbox
                  size="sm"
                  className="gap-0"
                  label={<span className="sr-only">Select all rows on this page</span>}
                  checked={allOnPage || (visible.some((r) => picked.has(r.id)) ? "indeterminate" : false)}
                  onCheckedChange={() => {
                    const next = new Set(picked);
                    visible.forEach((r) => (allOnPage ? next.delete(r.id) : next.add(r.id)));
                    setPicked(next);
                  }}
                />
              </th>
              {shownCols.map((c) => {
                const at = view.sort.findIndex((s) => s.key === c.key);
                const dir = view.sort[at]?.dir;
                const Icon = !dir ? ArrowUpDown : dir === "asc" ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={c.key}
                    aria-sort={dir ? (dir === "asc" ? "ascending" : "descending") : undefined}
                    className={cn("px-4 py-2.5 font-medium whitespace-nowrap", c.align === "right" && "text-right")}
                  >
                    {c.sortable === false ? (
                      c.header
                    ) : (
                      <button
                        type="button"
                        title="Click to sort. Shift + click to sort by more than one column."
                        onClick={(e) => change({ sort: nextSort(view.sort, c.key, e.shiftKey) })}
                        className={cn("inline-flex items-center gap-1 rounded-md hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none", dir && "text-foreground")}
                      >
                        {c.header}
                        <Icon className="size-3.5" aria-hidden="true" />
                        {dir && view.sort.length > 1 && <span className="tabular-nums">{at + 1}</span>}
                      </button>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y">
            {visible.map((r, i) => {
              const starts = groupCol && (i === 0 || visible[i - 1][groupCol.key] !== r[groupCol.key]);
              return (
                <Fragment key={r.id}>
                  {starts && (
                    <tr className="bg-muted/60">
                      <th scope="colgroup" colSpan={shownCols.length + 1} className="px-4 py-2 text-left text-xs font-semibold">
                        {groupCol.text?.(r)}
                        <span className="ml-2 font-normal text-muted-foreground tabular-nums">{sorted.filter((x) => x[groupCol.key] === r[groupCol.key]).length}</span>
                      </th>
                    </tr>
                  )}
                  <tr className={cn("transition-colors hover:bg-muted/40", picked.has(r.id) && "bg-muted/60")}>
                    <td className={cn("px-4", pad)}>
                      <InkStrokeCheckbox
                        size="sm"
                        className="gap-0"
                        label={<span className="sr-only">Select {rowLabel(r)}</span>}
                        checked={picked.has(r.id)}
                        onCheckedChange={() => {
                          const next = new Set(picked);
                          if (next.has(r.id)) next.delete(r.id);
                          else next.add(r.id);
                          setPicked(next);
                        }}
                      />
                    </td>
                    {shownCols.map((c) => (
                      <td key={c.key} className={cn("px-4 whitespace-nowrap", pad, c.align === "right" && "text-right tabular-nums")}>
                        {c.render ? c.render(r) : String(r[c.key])}
                      </td>
                    ))}
                  </tr>
                </Fragment>
              );
            })}
            {visible.length === 0 && (
              <tr>
                <td colSpan={shownCols.length + 1} className="px-4 py-10 text-center text-muted-foreground">
                  <p>{search ? `No rows match “${search}”.` : "Nothing matches your filters."}</p>
                  {(search || chips.length > 0) && (
                    <PulseLoadingButton variant="outline" size="sm" onClick={clearFilters} className="mt-3">
                      Clear search and filters
                    </PulseLoadingButton>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-t px-4 py-2 text-sm text-muted-foreground">
        <p aria-live="polite" className="tabular-nums">
          {sorted.length ? `${current * size + 1}–${Math.min((current + 1) * size, sorted.length)} of ${sorted.length}` : "0 rows"}
          {sorted.length < rows.length && ` (filtered from ${rows.length})`}
        </p>
        {pages > 1 && <PillPagination page={current + 1} total={pages} onPageChange={(p) => setPage(p - 1)} className="shadow-none [&_button]:size-8" />}
      </div>
    </div>
  );
}

export default SortableDataTable;
