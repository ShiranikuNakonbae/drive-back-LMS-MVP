import { CourseStatus, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { isPrivilegedRole } from "@/lib/permissions";
import { slugify, toJSONSafe } from "@/lib/utils";
import { getDashboardCourses } from "@/server/queries/courses";

const createCourseSchema = z.object({
  title: z.string().min(3).max(120),
  slug: z.string().min(3).max(120).optional(),
  shortDescription: z.string().max(240).optional(),
  description: z.string().max(5000).optional(),
  thumbnailUrl: z.string().url().optional(),
  status: z.nativeEnum(CourseStatus).default(CourseStatus.DRAFT),
});

export async function GET() {
  const session = await getSession();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const courses = await getDashboardCourses(session.user.id);
  return NextResponse.json(courses);
}

export async function POST(request: Request) {
  const session = await getSession();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isPrivilegedRole(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const json = await request.json();
  const payload = createCourseSchema.parse(json);
  const slug = payload.slug ? slugify(payload.slug) : slugify(payload.title);

  try {
    const course = await db.course.create({
      data: {
        slug,
        title: payload.title,
        shortDescription: payload.shortDescription,
        description: payload.description,
        thumbnailUrl: payload.thumbnailUrl,
        status: payload.status,
        publishedAt: payload.status === CourseStatus.PUBLISHED ? new Date() : null,
        createdById: session.user.id,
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
