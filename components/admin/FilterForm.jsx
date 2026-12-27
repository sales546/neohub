"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

/** Fields that end up in the address. Unlike a plain form it does not reload the page. */
export default function FilterForm({ children, submit = "Show", className = "items-center" }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  return (
    <form
      data-pending={pending}
      className={`flex flex-wrap gap-2 ${className}`}
      onSubmit={(event) => {
        event.preventDefault();
        const query = new URLSearchParams(new FormData(event.currentTarget));
        start(() => router.push(`${pathname}?${query}`));
      }}
    >
      {children}
      <Button type="submit" variant="outline">{submit}</Button>
    </form>
  );
}
