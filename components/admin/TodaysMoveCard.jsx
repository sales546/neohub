import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function TodaysMoveCard({ move }) {
  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardHeader>
        <CardDescription className="flex items-center gap-1.5 font-medium text-primary">
          <Sparkles className="size-4" /> Today’s move
        </CardDescription>
        <CardTitle className="text-lg">{move ? move.title : "All clear"}</CardTitle>
        <CardDescription>
          {move
            ? move.reason
            : "No urgent SEO gaps. Keep leads moving and publish the next Gomti Nagar post when you have proof to add."}
        </CardDescription>
      </CardHeader>
      <CardFooter className="flex flex-wrap gap-2">
        {move ? (
          <>
            <Button asChild>
              <Link href={move.writeHref}>{move.writeHref.includes("/blogs/new") ? "Write draft" : "Open"}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={move.kitHref}>Campaign kit</Link>
            </Button>
            {move.fixHref ? (
              <Button asChild variant="outline">
                <Link href={move.fixHref}>{move.fixLabel || "Fix issue"}</Link>
              </Button>
            ) : null}
          </>
        ) : (
          <Button asChild>
            <Link href="/admin/growth">Open growth</Link>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
