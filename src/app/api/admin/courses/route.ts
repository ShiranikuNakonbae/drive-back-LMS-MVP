import { CourseStatus, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { slugify, toJSONSafe } from "@/lib/utils";
import { getManagedCourses } from "@/server/queries/admin/courses";
import { requirePrivilegedSession } from "@/server/services/admin-auth";

const createCourseSchema = z.object({
  title: z.string().min(3).max(120),
  slug: z.string().min(3).max(120).optional(),
  shortDescription: z.string().max(240).optional().or(z.literal("")),
  description: z.string().max(5000).optional().or(z.literal("")),
  thumbnailUrl: z.string().url().optional().or(z.literal("")),
  status: z.nativeEnum(CourseStatus).default(CourseStatus.DRAFT),
});

export async function GET() {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const courses = await getManagedCourses(auth.session.user.id, auth.session.user.role);
  return NextResponse.json(toJSONSafe(courses));
}

export async function POST(request: Request) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const payload = createCourseSchema.parse(await request.json());
  const slug = payload.slug ? slugify(payload.slug) : slugify(payload.title);

  try {
    const course = await db.course.create({
      data: {
        title: payload.title,
        slug,
        shortDescription: payload.shortDescription || null,
        description: payload.description || null,
        thumbnailUrl: payload.thumbnailUrl || null,
        status: payload.status,
        publishedAt: payload.status === CourseStatus.PUBLISHED ? new Date() : null,
        createdById: auth.session.user.id,
      },
    });

    return NextResponse.json(toJSONSafe(course), { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "A course with this slug already exists." },
        { status: 409 },
      );
    }

    throw error;
  }
}
