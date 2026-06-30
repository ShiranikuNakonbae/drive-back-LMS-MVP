import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { canManageCourse } from "@/lib/permissions";
import { toJSONSafe } from "@/lib/utils";
import { requirePrivilegedSession } from "@/server/services/admin-auth";

const createLessonSchema = z.object({
  moduleId: z.string().min(1),
  title: z.string().min(2).max(140),
  description: z.string().max(3000).optional().or(z.literal("")),
  position: z.number().int().positive().optional(),
  isPreview: z.boolean().default(false),
});

export async function POST(request: Request) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const payload = createLessonSchema.parse(await request.json());
  const courseModule = await db.module.findUnique({
    where: { id: payload.moduleId },
    include: { course: true },
  });
  if (!courseModule) {
    return NextResponse.json({ error: "Module not found" }, { status: 404 });
  }

  if (
    !canManageCourse({
      role: auth.session.user.role,
      courseCreatedById: courseModule.course.createdById,
      currentUserId: auth.session.user.id,
    })
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const currentMax = await db.lesson.aggregate({
    where: { moduleId: payload.moduleId },
    _max: { position: true },
  });

  const lesson = await db.lesson.create({
    data: {
      moduleId: payload.moduleId,
      title: payload.title,
      description: payload.description || null,
      position: payload.position ?? (currentMax._max.position ?? 0) + 1,
      isPreview: payload.isPreview,
    },
  });

  return NextResponse.json(toJSONSafe(lesson), { status: 201 });
}
