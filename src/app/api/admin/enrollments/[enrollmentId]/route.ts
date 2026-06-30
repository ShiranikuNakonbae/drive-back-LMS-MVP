import { EnrollmentStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { canManageCourse } from "@/lib/permissions";
import { toJSONSafe } from "@/lib/utils";
import { requirePrivilegedSession } from "@/server/services/admin-auth";

const updateEnrollmentSchema = z.object({
  status: z.nativeEnum(EnrollmentStatus),
});

async function getManagedEnrollment(
  enrollmentId: string,
  userId: string,
  role: Parameters<typeof canManageCourse>[0]["role"],
) {
  const enrollment = await db.enrollment.findUnique({
    where: { id: enrollmentId },
    include: {
      course: true,
    },
  });

  if (!enrollment) {
    return null;
  }

  if (
    !canManageCourse({
      role,
      courseCreatedById: enrollment.course.createdById,
      currentUserId: userId,
    })
  ) {
    return false as const;
  }

  return enrollment;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ enrollmentId: string }> },
) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const { enrollmentId } = await params;
  const enrollment = await getManagedEnrollment(
    enrollmentId,
    auth.session.user.id,
    auth.session.user.role,
  );
  if (enrollment === null) {
    return NextResponse.json({ error: "Enrollment not found" }, { status: 404 });
  }
  if (enrollment === false) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const payload = updateEnrollmentSchema.parse(await request.json());
  const updated = await db.enrollment.update({
    where: { id: enrollmentId },
    data: { status: payload.status },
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

  return NextResponse.json(toJSONSafe(updated));
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ enrollmentId: string }> },
) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const { enrollmentId } = await params;
  const enrollment = await getManagedEnrollment(
    enrollmentId,
    auth.session.user.id,
    auth.session.user.role,
  );
  if (enrollment === null) {
    return NextResponse.json({ error: "Enrollment not found" }, { status: 404 });
  }
  if (enrollment === false) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await db.enrollment.delete({ where: { id: enrollmentId } });
  return NextResponse.json({ success: true });
}
