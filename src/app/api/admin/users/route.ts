import { NextResponse } from "next/server";

import { toJSONSafe } from "@/lib/utils";
import { getAdminUsers } from "@/server/queries/admin/users";
import { requireAdminSession } from "@/server/services/admin-auth";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return auth.response;
  }

  const users = await getAdminUsers(auth.session.user.role);
  return NextResponse.json(toJSONSafe(users));
}
