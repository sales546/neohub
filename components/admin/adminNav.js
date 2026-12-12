import { Building2, FileText, Inbox, LayoutDashboard, MessageSquareQuote, TrendingUp } from "lucide-react";

export const ADMIN_NAV_GROUPS = [
  {
    id: "ops",
    label: "Operations",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
      { href: "/admin/leads", label: "Leads", icon: Inbox, permission: "crm.lead.read" },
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
      { href: "/admin/blogs", label: "Blogs", icon: FileText, permission: "content.blog.manage" },
      { href: "/admin/testimonials", label: "Testimonials", icon: MessageSquareQuote, permission: "content.testimonial.manage" },
      { href: "/admin/growth", label: "SEO & keywords", icon: TrendingUp, permission: "content.seo.manage" },
    ],
  },
];

export const ADMIN_JUMP_ITEMS = [
  { href: "/admin", label: "Overview", hint: "Leads, drafts, today’s move" },
  { href: "/admin/leads", label: "Leads", hint: "Tours and contact messages", permission: "crm.lead.read" },
  { href: "/admin/locations", label: "Locations", hint: "Cities, centres, inventory" },
  { href: "/admin/blogs", label: "Blogs", hint: "SEO posts", permission: "content.blog.manage" },
  { href: "/admin/blogs/new", label: "New blog post", hint: "Write", permission: "content.blog.manage" },
  { href: "/admin/testimonials", label: "Testimonials", hint: "Homepage quotes", permission: "content.testimonial.manage" },
  { href: "/admin/growth", label: "SEO & keywords", hint: "Health, gaps, campaign kits", permission: "content.seo.manage" },
  { href: "/", label: "View website", hint: "neohubspaces.in", external: true },
];

/** Menu items this user may open. Hiding is convenience only; pages and RLS still enforce access. */
export function allowed(items, permissions) {
  const all = permissions.includes("*");
  return items.filter((item) => !item.permission || all || permissions.includes(item.permission));
}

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
