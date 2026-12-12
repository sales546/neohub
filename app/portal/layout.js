import { TooltipProvider } from "@/components/ui/tooltip";
import { constructMetadata } from "@/lib/seo/metadata";
import "../admin/globals.css";

export const metadata = constructMetadata({
  title: "NeoHub client portal",
  description: "Invoices, tickets, bookings and documents for NeoHub members.",
  canonical: "/portal",
  absoluteTitle: true,
  noIndex: true,
});

export default function PortalRootLayout({ children }) {
  return <TooltipProvider>{children}</TooltipProvider>;
}
