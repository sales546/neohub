import {
  BadgeIndianRupee, Bell, Building2, CalendarClock, CalendarDays, ClipboardCheck, ClipboardList, FileSignature,
  FileText, Handshake, Headset, Inbox, LayoutDashboard, LineChart, Megaphone, MessageSquareQuote, PackageOpen,
  Receipt, ScrollText, Settings, ShieldCheck, TrendingUp, UserCog, UserRoundCheck, Users, Wallet, Workflow, Wrench,
} from "lucide-react";

export const ADMIN_NAV_GROUPS = [
  {
    id: "ops",
    label: "Operations",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
      { href: "/admin/leads", label: "Leads", icon: Inbox, permission: "crm.lead.read" },
      { href: "/admin/companies", label: "Clients", icon: Handshake, permission: "crm.company.read" },
      { href: "/admin/tickets", label: "Helpdesk", icon: Headset, permission: "tickets.read" },
      { href: "/admin/bookings", label: "Bookings", icon: CalendarClock, permission: "bookings.manage" },
      { href: "/admin/visitors", label: "Visitors", icon: UserRoundCheck, permission: "visitors.manage" },
      { href: "/admin/notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    id: "revenue",
    label: "Revenue",
    items: [
      { href: "/admin/quotes", label: "Quotes", icon: FileText, permission: "crm.quote.manage" },
      { href: "/admin/contracts", label: "Contracts", icon: FileSignature, permission: "contracts.read" },
      { href: "/admin/billing", label: "Invoices", icon: Receipt, permission: "billing.read" },
      { href: "/admin/payments", label: "Payments & TDS", icon: Wallet, permission: "billing.read" },
      { href: "/admin/billing/ageing", label: "Ageing", icon: BadgeIndianRupee, permission: "billing.read" },
    ],
  },
  {
    id: "spaces",
    label: "Spaces",
    items: [
      { href: "/admin/locations", label: "Locations", icon: Building2 },
      { href: "/admin/checklists", label: "Checklists", icon: ClipboardCheck, permission: "checklists.run" },
      { href: "/admin/facilities/assets", label: "Facilities", icon: Wrench, permission: "facilities.read" },
    ],
  },
  {
    id: "people",
    label: "People",
    items: [
      { href: "/admin/me", label: "My attendance & leave", icon: CalendarDays },
      { href: "/admin/hr/employees", label: "Employees", icon: Users, permission: "hr.roster.manage" },
      { href: "/admin/hr/rosters", label: "Rosters", icon: ClipboardList, permission: "hr.roster.manage" },
      { href: "/admin/hr/leave", label: "Leave", icon: CalendarDays, permission: "leave.approve" },
      { href: "/admin/hr/payroll", label: "Payroll", icon: BadgeIndianRupee, permission: "hr.manage" },
      { href: "/admin/staff", label: "Staff & access", icon: UserCog, permission: "staff.manage" },
    ],
  },
  {
    id: "community",
    label: "Community",
    items: [
      { href: "/admin/community/announcements", label: "Announcements", icon: Megaphone, permission: "community.manage" },
      { href: "/admin/community/events", label: "Events", icon: CalendarDays, permission: "community.manage" },
    ],
  },
  {
    id: "insights",
    label: "Insights & admin",
    items: [
      { href: "/admin/reports", label: "Reports", icon: LineChart, permission: "reports.read" },
      { href: "/admin/automation", label: "Automation", icon: Workflow, permission: "automation.manage" },
      { href: "/admin/finance/exports", label: "Accounting exports", icon: PackageOpen, permission: "billing.read" },
      { href: "/admin/compliance", label: "Data requests", icon: ShieldCheck, permission: "compliance.manage" },
      { href: "/admin/audit", label: "Audit log", icon: ScrollText, permission: "audit.read" },
      { href: "/admin/settings", label: "Settings", icon: Settings, permission: "settings.manage" },
      { href: "/admin/security", label: "Two-factor login", icon: ShieldCheck },
    ],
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

// Sub-pages reachable from a section's own tabs; listed for ⌘K and the header title.
const SUB_PAGES = [
  { href: "/admin/blogs/new", label: "New blog post", group: "Website", permission: "content.blog.manage" },
  { href: "/admin/checklists/setup", label: "Checklist setup", group: "Spaces", permission: "facilities.manage" },
  { href: "/admin/facilities/vendors", label: "Vendors", group: "Spaces", permission: "facilities.read" },
  { href: "/admin/facilities/maintenance", label: "Maintenance", group: "Spaces", permission: "facilities.read" },
  { href: "/admin/facilities/stock", label: "Stock", group: "Spaces", permission: "facilities.read" },
  { href: "/admin/hr/attendance", label: "Attendance register", group: "People", permission: "hr.roster.manage" },
  { href: "/admin/hr/shifts", label: "Shifts", group: "People", permission: "hr.roster.manage" },
  { href: "/admin/hr/leave-types", label: "Leave types", group: "People", permission: "hr.manage" },
  { href: "/admin/hr/holidays", label: "Holidays", group: "People", permission: "hr.manage" },
  { href: "/admin/staff/roles", label: "Role permissions", group: "People", permission: "staff.manage" },
  { href: "/admin/helpdesk/categories", label: "Ticket categories", group: "Operations", permission: "helpdesk.settings.manage" },
  { href: "/admin/helpdesk/sla", label: "SLA policies", group: "Operations", permission: "helpdesk.settings.manage" },
  { href: "/admin/helpdesk/replies", label: "Canned replies", group: "Operations", permission: "helpdesk.settings.manage" },
  { href: "/admin/billing/run", label: "Monthly billing run", group: "Revenue", permission: "billing.manage" },
];

export const ADMIN_JUMP_ITEMS = [
  ...ADMIN_NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ href: i.href, label: i.label, hint: g.label, permission: i.permission }))),
  ...SUB_PAGES.map((p) => ({ href: p.href, label: p.label, hint: p.group, permission: p.permission })),
  { href: "/", label: "View website", hint: "neohubspaces.in", external: true },
];

/** Menu items this user may open. Hiding is convenience only; pages and RLS still enforce access. */
export function allowed(items, permissions) {
  const all = permissions.includes("*");
  return items.filter((item) => !item.permission || all || permissions.includes(item.permission));
}

const ALL_PAGES = [
  ...ADMIN_NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ href: i.href, title: i.label, kicker: g.label }))),
  ...SUB_PAGES.map((p) => ({ href: p.href, title: p.label, kicker: p.group })),
];

/** Header kicker and title: the longest registered path that prefixes the current one. */
export function headerMeta(pathname) {
  const match = ALL_PAGES.filter((p) => pathname === p.href || (p.href !== "/admin" && pathname.startsWith(`${p.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return match ? { kicker: match.kicker, title: match.title } : { kicker: "NeoHub", title: "Admin" };
}
