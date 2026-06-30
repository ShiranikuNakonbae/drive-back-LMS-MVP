import { NextResponse } from "next/server";

import { toJSONSafe } from "@/lib/utils";
import { getAdminDashboardData } from "@/server/queries/admin/dashboard";
import { requirePrivilegedSession } from "@/server/services/admin-auth";

export async function GET() {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const data = await getAdminDashboardData(auth.session.user.id, auth.session.user.role);
  return NextResponse.json(toJSONSafe(data));
}
