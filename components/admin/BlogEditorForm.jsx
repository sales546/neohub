"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/ui/form-fields";

function Field({ id, label, children }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

export default function BlogEditorForm({ action, post, defaults }) {
  const values = {
    title: post?.title || defaults?.title || "",
    slug: post?.slug || defaults?.slug || "",
    excerpt: post?.excerpt || defaults?.excerpt || "",
    body_html: post?.body_html || defaults?.body_html || "",
    cover_image_url: post?.cover_image_url || defaults?.cover_image_url || "/assets/blog-covers/neohub-gomti-nagar-hub.webp",
    author: post?.author || defaults?.author || "NeoHub Team",
    status: post?.status || defaults?.status || "draft",
    meta_title: post?.meta_title || defaults?.meta_title || "",
    meta_description: post?.meta_description || defaults?.meta_description || "",
    focus_keyword: post?.focus_keyword || defaults?.focus_keyword || "",
  };

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      {post?.id ? <input type="hidden" name="id" value={post.id} /> : null}

      <Card>
        <CardContent className="grid gap-4">
          {defaults?.focus_keyword ? (
            <Alert>
              <AlertDescription>
                Prefilling from keyword “{defaults.focus_keyword}”. Edit the outline, then save as draft.
              </AlertDescription>
            </Alert>
          ) : null}
          <Field id="title" label="Title">
            <Input id="title" name="title" defaultValue={values.title} required />
          </Field>
          <Field id="slug" label="Slug">
            <Input id="slug" name="slug" defaultValue={values.slug} placeholder="auto-from-title-if-empty" />
          </Field>
          <Field id="excerpt" label="Excerpt">
            <Textarea id="excerpt" name="excerpt" defaultValue={values.excerpt} />
          </Field>
          <Field id="body_html" label="Body HTML">
            <Textarea id="body_html" name="body_html" defaultValue={values.body_html} required className="min-h-96 font-mono text-xs" />
          </Field>
        </CardContent>
      </Card>

      <div className="grid h-fit gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Publishing</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Field id="status" label="Status">
              <Select name="status" defaultValue={values.status}>
                <SelectTrigger id="status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field id="author" label="Author">
              <Input id="author" name="author" defaultValue={values.author} />
            </Field>
            <Field id="cover_image_url" label="Cover image URL">
              <Input id="cover_image_url" name="cover_image_url" defaultValue={values.cover_image_url} />
            </Field>
            <SubmitButton >Save post</SubmitButton>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Search</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Field id="focus_keyword" label="Focus keyword">
              <Input id="focus_keyword" name="focus_keyword" defaultValue={values.focus_keyword} />
            </Field>
            <Field id="meta_title" label="Meta title">
              <Input id="meta_title" name="meta_title" defaultValue={values.meta_title} />
            </Field>
            <Field id="meta_description" label="Meta description">
              <Textarea id="meta_description" name="meta_description" defaultValue={values.meta_description} />
            </Field>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
