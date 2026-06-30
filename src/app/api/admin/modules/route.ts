import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { canManageCourse } from "@/lib/permissions";
import { toJSONSafe } from "@/lib/utils";
import { requirePrivilegedSession } from "@/server/services/admin-auth";

const createModuleSchema = z.object({
  courseId: z.string().min(1),
  title: z.string().min(2).max(120),
  description: z.string().max(2000).optional().or(z.literal("")),
  position: z.number().int().positive().optional(),
});

export async function POST(request: Request) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const payload = createModuleSchema.parse(await request.json());
  const course = await db.course.findUnique({
    where: { id: payload.courseId },
  });
  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }

  if (
    !canManageCourse({
      role: auth.session.user.role,
      courseCreatedById: course.createdById,
      currentUserId: auth.session.user.id,
    })
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const currentMax = await db.module.aggregate({
    where: { courseId: payload.courseId },
    _max: { position: true },
  });

  const courseModule = await db.module.create({
    data: {
      courseId: payload.courseId,
      title: payload.title,
      description: payload.description || null,
      position: payload.position ?? (currentMax._max.position ?? 0) + 1,
    },
  });

  return NextResponse.json(toJSONSafe(courseModule), { status: 201 });
}
