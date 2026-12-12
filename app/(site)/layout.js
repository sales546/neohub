import "./globals.css";
import SiteShell from "@/components/SiteShell";
import { rootMetadata } from "@/lib/seo/metadata";

export const metadata = rootMetadata();

export default function SiteLayout({ children }) {
  return <SiteShell>{children}</SiteShell>;
}
