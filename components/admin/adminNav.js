import { Building2, FileText, Inbox, LayoutDashboard, MessageSquareQuote, TrendingUp } from "lucide-react";

export const ADMIN_NAV_GROUPS = [
  {
    id: "ops",
    label: "Operations",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
      { href: "/admin/leads", label: "Leads", icon: Inbox },
    ],
  },
  {
    id: "spaces",
    label: "Spaces",
    items: [{ href: "/admin/locations", label: "Locations", icon: Building2 }],
  },
  {
    id: "content",
    label: "Website",
    items: [
      { href: "/admin/blogs", label: "Blogs", icon: FileText },
      { href: "/admin/testimonials", label: "Testimonials", icon: MessageSquareQuote },
      { href: "/admin/growth", label: "SEO & keywords", icon: TrendingUp },
    ],
  },
];

export const ADMIN_JUMP_ITEMS = [
  { href: "/admin", label: "Overview", hint: "Leads, drafts, today’s move" },
  { href: "/admin/leads", label: "Leads", hint: "Tours and contact messages" },
  { href: "/admin/locations", label: "Locations", hint: "Cities, centres, inventory" },
  { href: "/admin/blogs", label: "Blogs", hint: "SEO posts" },
  { href: "/admin/blogs/new", label: "New blog post", hint: "Write" },
  { href: "/admin/testimonials", label: "Testimonials", hint: "Homepage quotes" },
  { href: "/admin/growth", label: "SEO & keywords", hint: "Health, gaps, campaign kits" },
  { href: "/", label: "View website", hint: "neohubspaces.in", external: true },
];

export function headerMeta(pathname) {
  if (pathname === "/admin") return { kicker: "Operations", title: "Overview" };
  if (pathname.startsWith("/admin/leads")) return { kicker: "Operations", title: "Leads" };
  if (pathname.startsWith("/admin/locations/")) return { kicker: "Spaces", title: "Centre" };
  if (pathname.startsWith("/admin/locations")) return { kicker: "Spaces", title: "Locations" };
  if (pathname === "/admin/blogs/new") return { kicker: "Website", title: "New post" };
  if (pathname.startsWith("/admin/blogs/")) return { kicker: "Website", title: "Edit post" };
  if (pathname.startsWith("/admin/blogs")) return { kicker: "Website", title: "Blogs" };
  if (pathname.startsWith("/admin/testimonials")) return { kicker: "Website", title: "Testimonials" };
  if (pathname.startsWith("/admin/growth")) return { kicker: "Website", title: "SEO & keywords" };
  return { kicker: "NeoHub", title: "Admin" };
}
