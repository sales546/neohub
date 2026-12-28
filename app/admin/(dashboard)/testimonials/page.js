import { requirePermission } from "@/lib/admin";
import { deleteTestimonial, saveTestimonial } from "./actions";
import AdminDataTable from "@/components/admin/AdminDataTable";
import { PAGE_SIZE, ilikeOr, parseListParams } from "@/lib/admin/listParams";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmSubmit } from "@/components/ui/form-fields";
import { SubmitButton } from "@/components/ui/form-fields";
import InkStrokeCheckbox from "@/components/ui/ink-stroke-checkbox";

const FILTERS = [
  {
    name: "published",
    label: "Visibility",
    options: [
      { value: "all", label: "All" },
      { value: "yes", label: "Published" },
      { value: "no", label: "Hidden" },
    ],
  },
];

export default async function AdminTestimonialsPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("content.testimonial.manage");
  const params = parseListParams(sp, {
    defaultSort: "sort_order",
    defaultDir: "asc",
    allowSort: ["sort_order", "created_at", "name"],
  });
  const published = params.get("published");
  const current = {
    q: params.q,
    published,
    sort: params.sort,
    dir: params.dir,
  };

  let query = supabase.from("testimonials").select("*", { count: "exact" });
  if (published === "yes") query = query.eq("is_published", true);
  if (published === "no") query = query.eq("is_published", false);
  const search = ilikeOr(params.q, ["name", "role", "text"]);
  if (search) query = query.or(search);

  const from = (params.page - 1) * PAGE_SIZE;
  const { data: items, count } = await query
    .order(params.sort, { ascending: params.dir === "asc" })
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);

  const total = count || 0;

  return (
    <>
      <PageHeader title="Testimonials" description="Manage homepage social proof."
        actions={<Button asChild variant="outline"><a href="/admin/print/review-qr" target="_blank" rel="noreferrer">Google review QR posters</a></Button>} />

      <div className="grid gap-6 xl:grid-cols-[22rem_1fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Add testimonial</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={saveTestimonial} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="role">Role / company</Label>
                <Input id="role" name="role" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="text">Quote</Label>
                <Textarea id="text" name="text" required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="image">Image path</Label>
                <Input id="image" name="image" defaultValue="/assets/testimg1_4d709d5b.png" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="rating">Rating</Label>
                  <Select name="rating" defaultValue="5">
                    <SelectTrigger id="rating" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["5", "4", "3", "2", "1"].map((n) => (
                        <SelectItem key={n} value={n}>
                          {n}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="sort_order">Sort order</Label>
                  <Input id="sort_order" name="sort_order" type="number" defaultValue={0} />
                </div>
              </div>
              <Label className="font-normal">
                <input type="hidden" name="is_published" value="false" />
                <InkStrokeCheckbox name="is_published" value="true" defaultChecked />
                Published
              </Label>
              <SubmitButton >Add testimonial</SubmitButton>
            </form>
          </CardContent>
        </Card>

        <AdminDataTable
          searchPlaceholder="Search name or quote"
          filters={FILTERS}
          total={total}
          page={params.page}
          basePath="/admin/testimonials"
          current={current}
          empty="No testimonials yet."
          filtered={Boolean(params.q || published)}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Person</TableHead>
                <TableHead>Quote</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {(items || []).map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="font-medium">{item.name}</div>
                    <div className="text-xs text-muted-foreground">{item.role}</div>
                  </TableCell>
                  <TableCell className="max-w-md whitespace-normal">
                    <p className="line-clamp-3">{item.text}</p>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={item.is_published ? "published" : "hidden"} />
                  </TableCell>
                  <TableCell>
                    <form action={deleteTestimonial}>
                      <input type="hidden" name="id" value={item.id} />
                      <ConfirmSubmit variant="destructive" size="sm" title={`Delete the testimonial from ${item.name}?`} description="It cannot be brought back." confirmLabel="Delete testimonial">
                        Delete
                      </ConfirmSubmit>
                    </form>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </AdminDataTable>
      </div>
    </>
  );
}
