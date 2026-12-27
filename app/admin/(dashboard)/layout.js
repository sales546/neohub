import AdminShell from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin";
import { fmtDateTime } from "@/lib/admin/time";
import { loadLocations, readScope } from "@/lib/admin/scope";

export default async function AdminDashboardLayout({ children }) {
  const { supabase, admin, permissions } = await requireAdmin();
  const [{ cities, centres }, scope, { data: alerts }] = await Promise.all([
    loadLocations(supabase),
    readScope(),
    supabase.from("notifications").select("id, title, body, link, read_at, created_at").order("created_at", { ascending: false }).limit(20),
  ]);
  const notes = (alerts || []).map((n) => ({ id: n.id, title: n.title, body: n.body, href: n.link || "/admin/notifications", unread: !n.read_at, when: fmtDateTime(n.created_at) }));

  return (
    <AdminShell email={admin.email} role={admin.role} permissions={permissions} scope={scope} cities={cities} centres={centres} notes={notes}>
      {children}
    </AdminShell>
  );
}
