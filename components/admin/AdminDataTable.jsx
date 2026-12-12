import { Suspense } from "react";
import AdminPagination from "@/components/admin/AdminPagination";
import AdminTableToolbar from "@/components/admin/AdminTableToolbar";
import { Card } from "@/components/ui/card";

export default function AdminDataTable({
  searchPlaceholder,
  filters,
  total,
  page,
  pageSize,
  basePath,
  current,
  empty,
  filtered,
  children,
}) {
  return (
    <Card className="gap-0 py-0">
      <Suspense fallback={<div className="h-16 border-b" aria-hidden="true" />}>
        <AdminTableToolbar searchPlaceholder={searchPlaceholder} filters={filters} />
      </Suspense>
      {total > 0 ? (
        <>
          <div className="overflow-x-auto px-2">{children}</div>
          <AdminPagination total={total} page={page} pageSize={pageSize} basePath={basePath} current={current} />
        </>
      ) : (
        <p className="px-6 py-12 text-center text-sm text-muted-foreground">
          {filtered ? "No rows match these filters." : empty}
        </p>
      )}
    </Card>
  );
}
