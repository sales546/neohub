"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** Shown when a page could not load, for example when the connection dropped during the sign-in check. */
export default function LoadError({ unstable_retry, className = "min-h-svh bg-muted/40" }) {
  return (
    <div className={`flex items-center justify-center p-6 ${className}`}>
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
