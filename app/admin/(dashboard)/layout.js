import AdminShell from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin";
import { loadLocations, readScope } from "@/lib/admin/scope";

export default async function AdminDashboardLayout({ children }) {
  const { supabase, admin, permissions } = await requireAdmin();
  const [{ cities, centres }, scope] = await Promise.all([loadLocations(supabase), readScope()]);

  return (
    <AdminShell email={admin.email} role={admin.role} permissions={permissions} scope={scope} cities={cities} centres={centres}>
      {children}
    </AdminShell>
  );
}
