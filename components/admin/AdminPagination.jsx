import Link from "next/link";
import { Button } from "@/components/ui/button";
import { pageCount, PAGE_SIZE, withParams } from "@/lib/admin/listParams";

export default function AdminPagination({ total, page, pageSize = PAGE_SIZE, basePath, current = {} }) {
  const pages = pageCount(total, pageSize);
  const single = total <= pageSize;

  return (
    <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-sm text-muted-foreground">
      <span>
        {single ? `${total} ${total === 1 ? "result" : "results"}` : `${total} results · page ${page} of ${pages}`}
      </span>
      {single ? null : (
        <div className="flex gap-2">
          {page > 1 ? (
            <Button asChild variant="outline" size="sm">
              <Link href={withParams(basePath, current, { page: page - 1 })}>Previous</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Previous
            </Button>
          )}
          {page < pages ? (
            <Button asChild variant="outline" size="sm">
              <Link href={withParams(basePath, current, { page: page + 1 })}>Next</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Next
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
