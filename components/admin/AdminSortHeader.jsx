import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import LinkPending from "@/components/admin/LinkPending";
import { TableHead } from "@/components/ui/table";
import { withParams } from "@/lib/admin/listParams";

export default function AdminSortHeader({ label, column, currentSort, currentDir, basePath, current = {} }) {
  const active = currentSort === column;
  const nextDir = active && currentDir === "desc" ? "asc" : "desc";
  const Arrow = currentDir === "asc" ? ArrowUp : ArrowDown;
  return (
    <TableHead aria-sort={active ? (currentDir === "asc" ? "ascending" : "descending") : "none"}>
      <Link
        className={`inline-flex items-center gap-1 hover:text-foreground ${active ? "text-foreground" : ""}`}
        href={withParams(basePath, current, { sort: column, dir: nextDir, page: 1 })}
      >
        {label}
        {active ? <Arrow className="size-3.5" aria-hidden="true" /> : null}
        <LinkPending />
      </Link>
    </TableHead>
  );
}
