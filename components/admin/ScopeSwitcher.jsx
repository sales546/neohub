"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Building2, Check, ChevronsUpDown, Globe, MapPin } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { setScope } from "@/app/admin/(dashboard)/scope-actions";

function scopeLabel(scope, cities, centres) {
  if (scope.kind === "city") return cities.find((c) => c.id === scope.id)?.name;
  if (scope.kind === "centre") return centres.find((c) => c.id === scope.id)?.name;
  return null;
}

export default function ScopeSwitcher({ scope, cities, centres }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const label = scopeLabel(scope, cities, centres) || "All locations";
  const value = scope.kind === "all" ? "all" : `${scope.kind}:${scope.id}`;

  function choose(next) {
    startTransition(async () => {
      await setScope(next);
      router.refresh();
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" disabled={pending} className="fy-focus flex w-full min-w-0 items-center gap-3 rounded-xl disabled:opacity-50">
          <div className="fy-primary flex size-10 flex-none items-center justify-center rounded-xl">
            <Building2 className="size-5" />
          </div>
          <div className="grid min-w-0 flex-1 text-left text-sm leading-tight max-sm:sr-only">
            <span className="truncate text-[18px] font-semibold tracking-[-0.03em]">NeoHub</span>
            <span className="truncate text-xs text-muted-foreground">{label}</span>
          </div>
          <ChevronsUpDown className="ml-auto size-4 flex-none text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-60" align="start">
        <DropdownMenuItem onSelect={() => choose("all")}>
          <Globe /> All locations
          {value === "all" ? <Check className="ml-auto" /> : null}
        </DropdownMenuItem>
        {cities.map((city) => (
          <div key={city.id}>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs text-muted-foreground">{city.state}</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => choose(`city:${city.id}`)}>
              <MapPin /> {city.name}
              {value === `city:${city.id}` ? <Check className="ml-auto" /> : null}
            </DropdownMenuItem>
            {centres
              .filter((centre) => centre.city_id === city.id)
              .map((centre) => (
                <DropdownMenuItem key={centre.id} className="pl-8" onSelect={() => choose(`centre:${centre.id}`)}>
                  {centre.name}
                  {value === `centre:${centre.id}` ? <Check className="ml-auto" /> : null}
                </DropdownMenuItem>
              ))}
          </div>
        ))}
        {!cities.length ? (
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
            No locations yet: apply the locations migration.
          </DropdownMenuLabel>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
