"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** Shown when a page could not load, for example when the connection dropped during the sign-in check. */
export default function LoadError({ unstable_retry }) {
  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/40 p-6">
      <Card className="w-full max-w-sm" role="alert">
        <CardHeader>
          <CardTitle className="text-xl">This page did not load</CardTitle>
          <CardDescription>The connection may have dropped. You have not been signed out.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => unstable_retry()}>Try again</Button>
        </CardContent>
      </Card>
    </div>
  );
}
