import Link from "next/link";
import AdminCopyButton from "@/components/admin/AdminCopyButton";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function CopyCard({ title, text, children }) {
  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardAction>
          <AdminCopyButton text={text} />
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">{children}</CardContent>
    </Card>
  );
}

export default function CampaignKitPanel({ kit }) {
  if (!kit) return null;

  const googleText = [...kit.google.headlines, ...kit.google.descriptions, kit.google.path].join("\n");
  const metaText = `${kit.meta.hook}\n\n${kit.meta.primary}\n\n${kit.meta.cta}`;
  const writeHref = `/admin/blogs/new?keyword=${encodeURIComponent(kit.keyword)}&title=${encodeURIComponent(kit.title)}`;

  return (
    <Card id="campaign-kit" className="border-primary/30">
      <CardHeader>
        <CardDescription className="font-medium text-primary">Campaign kit</CardDescription>
        <CardTitle className="text-lg">{kit.title}</CardTitle>
        <CardAction className="flex gap-2">
          <Button asChild>
            <Link href={writeHref}>Create draft post</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/growth">Close</Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <figure className="space-y-2">
            <img src={kit.ogImage} alt={`${kit.title} social preview`} width={1200} height={630} className="w-full rounded-lg border" />
            <figcaption className="text-xs text-muted-foreground">
              OG / ad still from the existing NeoHub image route. Use Higgsfield in Cursor if you need video or lifestyle shots.
            </figcaption>
          </figure>
          <div className="space-y-4 text-sm">
            <div>
              <h3 className="mb-2 font-semibold">Why this</h3>
              <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                {kit.why.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-2 font-semibold">Blog outline</h3>
              <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
                {kit.outline.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <CopyCard title="Google Search ad" text={googleText}>
            <p className="text-xs text-muted-foreground">{kit.google.path}</p>
            <ul className="space-y-1">
              {kit.google.headlines.map((line) => (
                <li key={line} className="font-medium">
                  {line}
                </li>
              ))}
              {kit.google.descriptions.map((line) => (
                <li key={line} className="text-muted-foreground">
                  {line}
                </li>
              ))}
            </ul>
          </CopyCard>
          <CopyCard title="Meta / Instagram" text={metaText}>
            <p className="font-medium">{kit.meta.hook}</p>
            <p className="text-muted-foreground">{kit.meta.primary}</p>
            <p className="font-medium text-primary">{kit.meta.cta}</p>
          </CopyCard>
          <CopyCard title="Sponsor / directory blurb" text={kit.sponsor}>
            <p className="text-muted-foreground">{kit.sponsor}</p>
          </CopyCard>
        </div>
      </CardContent>
    </Card>
  );
}
