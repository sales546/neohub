import { Suspense } from "react";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">Loading…</div>}>
      <AdminLoginForm />
    </Suspense>
  );
}
