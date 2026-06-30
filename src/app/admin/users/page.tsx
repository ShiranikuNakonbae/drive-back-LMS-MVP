import { redirect } from "next/navigation";

import { AdminUserTable } from "@/components/admin/admin-user-table";
import { getSession } from "@/lib/auth";
import { isAdminRole } from "@/lib/permissions";
import { toJSONSafe } from "@/lib/utils";
import { getAdminUsers } from "@/server/queries/admin/users";

export default async function AdminUsersPage() {
  const session = await getSession();

  if (!session?.user?.id || !isAdminRole(session.user.role)) {
    redirect("/admin");
  }

  const users = await getAdminUsers(session.user.role);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-white">User administration</h2>
        <p className="text-sm text-slate-300">
          Review user accounts, enrollment footprint, and promote instructors/admins.
        </p>
      </div>
      <AdminUserTable users={toJSONSafe(users)} />
    </div>
  );
}
