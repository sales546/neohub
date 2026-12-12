import { notFound } from "next/navigation";
import BlogEditorForm from "@/components/admin/BlogEditorForm";
import PageHeader from "@/components/admin/PageHeader";
import { requirePermission } from "@/lib/admin";
import { saveBlogPost } from "../actions";

export default async function EditBlogPage({ params }) {
  const { id } = await params;
  const { supabase } = await requirePermission("content.blog.manage");
  const { data: post } = await supabase
    .from("blog_post")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!post) notFound();

  return (
    <>
      <PageHeader title="Edit post" description={post.title} />
      <BlogEditorForm action={saveBlogPost} post={post} />
    </>
  );
}
