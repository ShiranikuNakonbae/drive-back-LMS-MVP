import { CourseStatus, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { slugify, toJSONSafe } from "@/lib/utils";
import { getOrCreateAppConfig } from "@/server/queries/app-config";
import { requirePrivilegedSession } from "@/server/services/admin-auth";

const onboardingSchema = z.object({
  platformName: z.string().min(2).max(120),
  supportEmail: z.union([z.literal(""), z.string().email()]).optional(),
  firstCourseTitle: z.string().max(120).optional().or(z.literal("")),
  firstCourseSlug: z.string().max(120).optional().or(z.literal("")),
  firstCourseDescription: z.string().max(5000).optional().or(z.literal("")),
  publishFirstCourse: z.boolean().default(false),
});

export async function GET() {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const config = await getOrCreateAppConfig();
  const courseCount = await db.course.count();

  return NextResponse.json(
    toJSONSafe({
      config,
      onboardingCompleted: Boolean(config.onboardingCompletedAt),
      courseCount,
    }),
  );
}

export async function POST(request: Request) {
  const auth = await requirePrivilegedSession();
  if (!auth.ok) {
    return auth.response;
  }

  const payload = onboardingSchema.parse(await request.json());

  try {
    const result = await db.$transaction(async (tx) => {
      const config = await tx.appConfig.upsert({
        where: { id: "default" },
        update: {
          platformName: payload.platformName,
          supportEmail: payload.supportEmail || null,
          onboardingCompletedAt: new Date(),
          onboardingCompletedByEmail: auth.session.user.email ?? null,
        },
        create: {
          id: "default",
          platformName: payload.platformName,
          supportEmail: payload.supportEmail || null,
          onboardingCompletedAt: new Date(),
          onboardingCompletedByEmail: auth.session.user.email ?? null,
        },
      });

      let course = null;
      const trimmedCourseTitle = payload.firstCourseTitle?.trim();

      if (trimmedCourseTitle) {
        const slug = payload.firstCourseSlug?.trim()
          ? slugify(payload.firstCourseSlug)
          : slugify(trimmedCourseTitle);

        course = await tx.course.create({
          data: {
            title: trimmedCourseTitle,
            slug,
            description: payload.firstCourseDescription?.trim() || null,
            shortDescription: payload.firstCourseDescription?.trim() || null,
            status: payload.publishFirstCourse
              ? CourseStatus.PUBLISHED
              : CourseStatus.DRAFT,
            publishedAt: payload.publishFirstCourse ? new Date() : null,
            createdById: auth.session.user.id,
          },
        });
      }

      return { config, course };
    });

    return NextResponse.json(toJSONSafe(result), { status: 201 });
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
