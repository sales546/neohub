"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function AdminTableToolbar({
  searchPlaceholder = "Search",
  searchParam = "q",
  filters = [],
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get(searchParam) || "");

  useEffect(() => {
    setQuery(searchParams.get(searchParam) || "");
  }, [searchParams, searchParam]);

  function replaceParams(mutate) {
    const next = new URLSearchParams(searchParams.toString());
    mutate(next);
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  useEffect(() => {
    const handle = setTimeout(() => {
      const current = searchParams.get(searchParam) || "";
      if (query.trim() === current) return;
      replaceParams((next) => {
        if (query.trim()) next.set(searchParam, query.trim());
        else next.delete(searchParam);
      });
    }, 280);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce query only
  }, [query]);

  return (
    <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
      <div className="relative w-full sm:max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          className="pl-8"
        />
      </div>
      <div className="flex flex-wrap gap-2 sm:ml-auto">
        {filters.map((filter) => (
          <Select
            key={filter.name}
            value={searchParams.get(filter.name) || filter.defaultValue || "all"}
            onValueChange={(value) =>
              replaceParams((next) => {
                if (!value || value === "all") next.delete(filter.name);
                else next.set(filter.name, value);
              })
            }
          >
            <SelectTrigger size="sm" aria-label={filter.label} className="min-w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {filter.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ))}
      </div>
    </div>
  );
}
