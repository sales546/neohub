import BlogEditorForm from "@/components/admin/BlogEditorForm";
import PageHeader from "@/components/admin/PageHeader";
import { requirePermission } from "@/lib/admin";
import { buildCampaignKit } from "@/lib/seo/campaignKit";
import { saveBlogPost } from "../actions";

export default async function NewBlogPage({ searchParams }) {
  await requirePermission("content.blog.manage");
  const sp = await searchParams;
  const keyword = String(sp.keyword || "").trim();
  const title = String(sp.title || "").trim();
  const defaults = keyword ? buildCampaignKit({ keyword, title }).draftPost : title ? { title } : null;

  return (
    <>
      <PageHeader
        title="New blog post"
        description={
          keyword
            ? `Draft seeded for “${keyword}”. Tighten the HTML, add local proof, then publish.`
            : "Write HTML body with clear H2s and FAQ sections for SEO/AIO."
        }
      />
      <BlogEditorForm action={saveBlogPost} defaults={defaults} />
    </>
  );
}
