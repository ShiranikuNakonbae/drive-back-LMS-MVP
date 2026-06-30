import { EnrollmentStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { canManageCourse } from "@/lib/permissions";
import { toJSONSafe } from "@/lib/utils";
import { requirePrivilegedSession } from "@/server/services/admin-auth";

const createEnrollmentSchema = z.object({
  courseId: z.string().min(1),
  userId: z.string().min(1),
  status: z.nativeEnum(EnrollmentStatus).default(EnrollmentStatus.ACTIVE),
});

export async function POST(request: Request) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const payload = createEnrollmentSchema.parse(await request.json());
  const course = await db.course.findUnique({ where: { id: payload.courseId } });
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

  const enrollment = await db.enrollment.upsert({
    where: {
      courseId_userId: {
        courseId: payload.courseId,
        userId: payload.userId,
      },
    },
    update: {
      status: payload.status,
    },
    create: {
      courseId: payload.courseId,
      userId: payload.userId,
      status: payload.status,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });

  return NextResponse.json(toJSONSafe(enrollment), { status: 201 });
}
