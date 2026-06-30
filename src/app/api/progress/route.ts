import { LessonProgressStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { canAccessLessonMaterial } from "@/lib/permissions";

const progressSchema = z.object({
  lessonId: z.string().min(1),
  status: z.nativeEnum(LessonProgressStatus).default(LessonProgressStatus.IN_PROGRESS),
  progressPercent: z.number().int().min(0).max(100),
  lastPositionSeconds: z.number().int().min(0).optional(),
});

export async function POST(request: Request) {
  const session = await getSession();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = progressSchema.parse(await request.json());

  const lesson = await db.lesson.findUnique({
    where: { id: payload.lessonId },
    include: {
      module: {
        include: {
          course: {
            include: {
              enrollments: {
                where: { userId: session.user.id },
                select: { status: true },
                take: 1,
              },
            },
          },
        },
      },
    },
  });

  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }

  const enrollmentStatus = lesson.module.course.enrollments[0]?.status;
  const canUpdate = canAccessLessonMaterial({
    role: session.user.role,
    courseStatus: lesson.module.course.status,
    enrollmentStatus,
    isPreview: lesson.isPreview,
  });

  if (!canUpdate) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const status =
    payload.progressPercent >= 100 ? LessonProgressStatus.COMPLETED : payload.status;

  const progress = await db.lessonProgress.upsert({
    where: {
      lessonId_userId: {
        lessonId: lesson.id,
        userId: session.user.id,
      },
    },
    update: {
      status,
      progressPercent: payload.progressPercent,
      lastPositionSeconds: payload.lastPositionSeconds,
      completedAt: status === LessonProgressStatus.COMPLETED ? new Date() : null,
    },
    create: {
      lessonId: lesson.id,
      userId: session.user.id,
      status,
      progressPercent: payload.progressPercent,
      lastPositionSeconds: payload.lastPositionSeconds,
      completedAt: status === LessonProgressStatus.COMPLETED ? new Date() : null,
    },
  });

  return NextResponse.json(progress);
}
