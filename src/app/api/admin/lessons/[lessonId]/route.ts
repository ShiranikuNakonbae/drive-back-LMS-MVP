import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { canManageCourse } from "@/lib/permissions";
import { toJSONSafe } from "@/lib/utils";
import { requirePrivilegedSession } from "@/server/services/admin-auth";

const updateLessonSchema = z.object({
  title: z.string().min(2).max(140).optional(),
  description: z.string().max(3000).nullable().optional(),
  position: z.number().int().positive().optional(),
  isPreview: z.boolean().optional(),
});

async function getManagedLesson(lessonId: string, userId: string, role: Parameters<typeof canManageCourse>[0]["role"]) {
  const lesson = await db.lesson.findUnique({
    where: { id: lessonId },
    include: {
      module: {
        include: {
          course: true,
        },
      },
    },
  });

  if (!lesson) {
    return null;
  }

  if (
    !canManageCourse({
      role,
      courseCreatedById: lesson.module.course.createdById,
      currentUserId: userId,
    })
  ) {
    return false as const;
  }

  return lesson;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ lessonId: string }> },
) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const { lessonId } = await params;
  const lesson = await getManagedLesson(lessonId, auth.session.user.id, auth.session.user.role);
  if (lesson === null) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }
  if (lesson === false) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const payload = updateLessonSchema.parse(await request.json());
  const updated = await db.lesson.update({
    where: { id: lessonId },
    data: {
      title: payload.title,
      description: payload.description,
      position: payload.position,
      isPreview: payload.isPreview,
    },
  });

  return NextResponse.json(toJSONSafe(updated));
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ lessonId: string }> },
) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const { lessonId } = await params;
  const lesson = await getManagedLesson(lessonId, auth.session.user.id, auth.session.user.role);
  if (lesson === null) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }
  if (lesson === false) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await db.lesson.delete({ where: { id: lessonId } });
  return NextResponse.json({ success: true });
}
