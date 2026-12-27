import Link from "next/link";
import { requirePermission } from "@/lib/admin";
import { softDeleteBlogPost } from "./actions";
import AdminDataTable from "@/components/admin/AdminDataTable";
import AdminSortHeader from "@/components/admin/AdminSortHeader";
import { PAGE_SIZE, ilikeOr, parseListParams } from "@/lib/admin/listParams";
import { formatAdminDate } from "@/lib/admin/formatDate";
import { Plus } from "lucide-react";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ConfirmSubmit } from "@/components/ui/form-fields";

const FILTERS = [
  {
    name: "status",
    label: "Status",
    options: [
      { value: "all", label: "All statuses" },
      { value: "published", label: "Published" },
      { value: "draft", label: "Draft" },
    ],
  },
];

export default async function AdminBlogsPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("content.blog.manage");
  const params = parseListParams(sp, {
    defaultSort: "updated_at",
    allowSort: ["updated_at", "title", "status"],
  });
  const status = params.get("status");
  const current = { q: params.q, status, sort: params.sort, dir: params.dir };

  let query = supabase
    .from("blog_post")
    .select("id, title, slug, status, published_at, updated_at, focus_keyword, meta_title, meta_description", {
      count: "exact",
    })
    .is("deleted_at", null);

  if (status) query = query.eq("status", status);
  const search = ilikeOr(params.q, ["title", "slug", "focus_keyword"]);
  if (search) query = query.or(search);

  const from = (params.page - 1) * PAGE_SIZE;
  const { data: posts, count } = await query
    .order(params.sort, { ascending: params.dir === "asc" })
    .range(from, from + PAGE_SIZE - 1);

  const total = count || 0;

  return (
    <>
      <PageHeader
        title="Blogs"
        description="Create and publish SEO-ready articles for Lucknow search."
        actions={
          <Button asChild>
            <Link href="/admin/blogs/new">
              <Plus /> New post
            </Link>
          </Button>
        }
      />

      <AdminDataTable
        searchPlaceholder="Search title, slug, focus keyword"
        filters={FILTERS}
        total={total}
        page={params.page}
        basePath="/admin/blogs"
        current={current}
        empty="No blog posts yet."
        filtered={Boolean(params.q || status)}
      >
        <Table>
          <TableHeader>
            <TableRow>
              <AdminSortHeader label="Title" column="title" currentSort={params.sort} currentDir={params.dir} basePath="/admin/blogs" current={current} />
              <AdminSortHeader label="Status" column="status" currentSort={params.sort} currentDir={params.dir} basePath="/admin/blogs" current={current} />
              <AdminSortHeader label="Updated" column="updated_at" currentSort={params.sort} currentDir={params.dir} basePath="/admin/blogs" current={current} />
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {(posts || []).map((post) => (
              <TableRow key={post.id}>
                <TableCell className="max-w-md whitespace-normal">
                  <div className="font-medium">{post.title}</div>
                  <div className="text-xs text-muted-foreground">/blog/{post.slug}</div>
                  {post.focus_keyword ? (
                    <div className="text-xs text-muted-foreground">{post.focus_keyword}</div>
                  ) : (
                    <div className="text-xs text-destructive">No focus keyword</div>
                  )}
                </TableCell>
                <TableCell>
                  <StatusBadge status={post.status} />
                  {!post.meta_title || !post.meta_description ? (
                    <div className="mt-1 text-xs text-muted-foreground">Meta incomplete</div>
                  ) : null}
                </TableCell>
                <TableCell className="tabular-nums">{formatAdminDate(post.updated_at)}</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/admin/blogs/${post.id}`}>Edit</Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <a href={`/blog/${post.slug}`} target="_blank" rel="noreferrer">
                        View
                      </a>
                    </Button>
                    <form action={softDeleteBlogPost}>
                      <input type="hidden" name="id" value={post.id} />
                      <ConfirmSubmit variant="destructive" size="sm" title={`Delete “${post.title}”?`} description="The post is taken off the website and out of this list." confirmLabel="Delete post">
                        Delete
                      </ConfirmSubmit>
                    </form>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </AdminDataTable>
    </>
  );
}
