"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

function range(page: number, total: number, siblings: number): (number | "…")[] {
  const out: (number | "…")[] = [];
  const start = Math.max(2, page - siblings);
  const end = Math.min(total - 1, page + siblings);
  out.push(1);
  if (start > 2) out.push("…");
  for (let i = start; i <= end; i++) out.push(i);
  if (end < total - 1) out.push("…");
  if (total > 1) out.push(total);
  return out;
}

export function PillPagination({
  page,
  total,
  onPageChange,
  siblings = 1,
  className,
}: {
  /** Current page, starting at 1. */
  page: number;
  total: number;
  onPageChange: (page: number) => void;
  /** Pages shown on each side of the current one. */
  siblings?: number;
  className?: string;
}) {
  const items = range(page, total, siblings);
  const btn = "inline-flex size-9 items-center justify-center rounded-full text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <nav aria-label="Pagination" className={cn("inline-flex items-center gap-1 rounded-full border bg-card p-1 shadow-sm", className)}>
      <button
        type="button"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className={cn(btn, "text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40")}
      >
        <ChevronLeft className="size-4" />
      </button>
      {items.map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="inline-flex size-9 items-center justify-center text-sm text-muted-foreground">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            aria-current={p === page ? "page" : undefined}
            aria-label={`Page ${p}`}
            onClick={() => onPageChange(p)}
            className={cn(
              btn,
              "relative tabular-nums",
              p === page ? "bg-foreground font-semibold text-background shadow" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        aria-label="Next page"
        disabled={page >= total}
        onClick={() => onPageChange(page + 1)}
        className={cn(btn, "text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40")}
      >
        <ChevronRight className="size-4" />
      </button>
    </nav>
  );
}

export default PillPagination;
