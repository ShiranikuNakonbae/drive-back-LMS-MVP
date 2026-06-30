import { UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { toJSONSafe } from "@/lib/utils";
import { requireAdminSession } from "@/server/services/admin-auth";

const updateUserSchema = z.object({
  role: z.nativeEnum(UserRole).optional(),
  name: z.string().min(1).max(120).nullable().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return auth.response;
  }

  const { userId } = await params;
  const existing = await db.user.findUnique({ where: { id: userId } });
  if (!existing) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const payload = updateUserSchema.parse(await request.json());
  const user = await db.user.update({
    where: { id: userId },
    data: {
      role: payload.role,
      name: payload.name,
    },
  });

  return NextResponse.json(toJSONSafe(user));
}
