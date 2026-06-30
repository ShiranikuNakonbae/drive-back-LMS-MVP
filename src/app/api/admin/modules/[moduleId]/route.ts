import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { canManageCourse } from "@/lib/permissions";
import { toJSONSafe } from "@/lib/utils";
import { requirePrivilegedSession } from "@/server/services/admin-auth";

const updateModuleSchema = z.object({
  title: z.string().min(2).max(120).optional(),
  description: z.string().max(2000).nullable().optional(),
  position: z.number().int().positive().optional(),
});

async function getManagedModule(
  moduleId: string,
  userId: string,
  role: Parameters<typeof canManageCourse>[0]["role"],
) {
  const courseModule = await db.module.findUnique({
    where: { id: moduleId },
    include: {
      course: true,
    },
  });

  if (!courseModule) {
    return null;
  }

  if (
    !canManageCourse({
      role,
      courseCreatedById: courseModule.course.createdById,
      currentUserId: userId,
    })
  ) {
    return false as const;
  }

  return courseModule;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ moduleId: string }> },
) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const { moduleId } = await params;
  const courseModule = await getManagedModule(
    moduleId,
    auth.session.user.id,
    auth.session.user.role,
  );
  if (courseModule === null) {
    return NextResponse.json({ error: "Module not found" }, { status: 404 });
  }
  if (courseModule === false) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const payload = updateModuleSchema.parse(await request.json());
  const updated = await db.module.update({
    where: { id: moduleId },
    data: {
      title: payload.title,
      description: payload.description,
      position: payload.position,
    },
  });

  return NextResponse.json(toJSONSafe(updated));
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ moduleId: string }> },
) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const { moduleId } = await params;
  const courseModule = await getManagedModule(
    moduleId,
    auth.session.user.id,
    auth.session.user.role,
  );
  if (courseModule === null) {
    return NextResponse.json({ error: "Module not found" }, { status: 404 });
  }
  if (courseModule === false) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await db.module.delete({ where: { id: moduleId } });
  return NextResponse.json({ success: true });
}
