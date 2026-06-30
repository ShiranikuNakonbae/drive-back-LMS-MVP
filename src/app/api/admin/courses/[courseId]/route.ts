import { CourseStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { canManageCourse } from "@/lib/permissions";
import { slugify, toJSONSafe } from "@/lib/utils";
import { getAdminCourseDetail } from "@/server/queries/admin/courses";
import { requirePrivilegedSession } from "@/server/services/admin-auth";

const updateCourseSchema = z.object({
  title: z.string().min(3).max(120).optional(),
  slug: z.string().min(3).max(120).optional(),
  shortDescription: z.string().max(240).nullable().optional(),
  description: z.string().max(5000).nullable().optional(),
  thumbnailUrl: z.string().url().nullable().optional(),
  status: z.nativeEnum(CourseStatus).optional(),
});

export async function GET(
  _: Request,
  { params }: { params: Promise<{ courseId: string }> },
) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const { courseId } = await params;
  const course = await getAdminCourseDetail(
    courseId,
    auth.session.user.id,
    auth.session.user.role,
  );

  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }

  return NextResponse.json(toJSONSafe(course));
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> },
) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const { courseId } = await params;
  const existing = await db.course.findUnique({ where: { id: courseId } });
  if (!existing) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }

  if (
    !canManageCourse({
      role: auth.session.user.role,
      courseCreatedById: existing.createdById,
      currentUserId: auth.session.user.id,
    })
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const payload = updateCourseSchema.parse(await request.json());
  const nextStatus = payload.status ?? existing.status;

  const course = await db.course.update({
    where: { id: courseId },
    data: {
      title: payload.title,
      slug: payload.slug ? slugify(payload.slug) : undefined,
      shortDescription: payload.shortDescription,
      description: payload.description,
      thumbnailUrl: payload.thumbnailUrl,
      status: nextStatus,
      publishedAt:
        nextStatus === CourseStatus.PUBLISHED
          ? existing.publishedAt ?? new Date()
          : payload.status
            ? null
            : existing.publishedAt,
    },
  });

  return NextResponse.json(toJSONSafe(course));
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ courseId: string }> },
) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const { courseId } = await params;
  const existing = await db.course.findUnique({ where: { id: courseId } });
  if (!existing) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }

  if (
    !canManageCourse({
      role: auth.session.user.role,
      courseCreatedById: existing.createdById,
      currentUserId: auth.session.user.id,
    })
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await db.course.delete({ where: { id: courseId } });
  return NextResponse.json({ success: true });
}
