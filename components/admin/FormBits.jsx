import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function Field({ id, label, hint, className, children }) {
  return (
    <div className={cn("grid gap-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

/** ?error= and ?notice= from server-action redirects. */
export function Notices({ sp }) {
  const error = typeof sp?.error === "string" ? sp.error.slice(0, 300) : null;
  const notice = typeof sp?.notice === "string" ? sp.notice.slice(0, 300) : null;
  return (
    <>
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {notice ? (
        <Alert>
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      ) : null}
    </>
  );
}

export function Stat({ label, value, hint }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
      </CardHeader>
      {hint ? <CardFooter className="text-sm text-muted-foreground">{hint}</CardFooter> : null}
    </Card>
  );
}

export function StatGrid({ children }) {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;
}

/** Form select. `blank` adds a "none" choice that server actions read as null. */
export function PickSelect({ id, name, options, defaultValue, blank, className, size, label }) {
  const first = blank ? "none" : options[0]?.[0];
  return (
    <Select name={name} defaultValue={defaultValue ?? first}>
      <SelectTrigger id={id} size={size} className={cn("w-full", className)} aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {blank ? <SelectItem value="none">{blank}</SelectItem> : null}
        {options.map(([value, text]) => (
          <SelectItem key={value} value={String(value)}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export const centreOptions = (centres) => centres.map((c) => [c.id, c.name]);
