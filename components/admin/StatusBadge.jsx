import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const GOOD = "border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
const WARN = "border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-300";

// One place that decides how each status word looks across every admin table.
const STYLES = {
  new: { variant: "default" },
  contacted: { variant: "secondary" },
  qualified: { variant: "outline", className: GOOD },
  closed: { variant: "outline" },
  spam: { variant: "destructive" },
  published: { variant: "outline", className: GOOD },
  draft: { variant: "secondary" },
  hidden: { variant: "secondary" },
  covered: { variant: "outline", className: GOOD },
  gap: { variant: "outline", className: WARN },
  high: { variant: "destructive" },
  medium: { variant: "outline", className: WARN },
  low: { variant: "secondary" },
  available: { variant: "outline", className: GOOD },
  blocked: { variant: "secondary" },
  maintenance: { variant: "outline", className: WARN },
  active: { variant: "default" },
  ended: { variant: "secondary" },
  cancelled: { variant: "outline" },
};

export default function StatusBadge({ status, children }) {
  const style = STYLES[status] || { variant: "outline" };
  return (
    <Badge variant={style.variant} className={cn("capitalize", style.className)}>
      {children || status}
    </Badge>
  );
}
