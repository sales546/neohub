"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import PillPagination from "@/components/ui/pill-pagination";
import { pageCount, PAGE_SIZE, withParams } from "@/lib/admin/listParams";

export default function AdminPagination({ total, page, pageSize = PAGE_SIZE, basePath, current = {} }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div data-pending={pending} className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm text-muted-foreground">
      <span>
        {total} {total === 1 ? "result" : "results"}
      </span>
      {total > pageSize ? (
        <PillPagination page={page} total={pageCount(total, pageSize)} onPageChange={(next) => start(() => router.push(withParams(basePath, current, { page: next })))} />
      ) : null}
    </div>
  );
}
