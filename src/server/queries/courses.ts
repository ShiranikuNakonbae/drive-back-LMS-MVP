import type { UserRole } from "@prisma/client";
import { EnrollmentStatus } from "@prisma/client";

import { db } from "@/lib/db";
import { canViewCourse } from "@/lib/permissions";

export async function getDashboardCourses(userId: string) {
  const enrollments = await db.enrollment.findMany({
    where: {
      userId,
      status: EnrollmentStatus.ACTIVE,
    },
    orderBy: {
      enrolledAt: "desc",
    },
    include: {
      course: {
        select: {
          id: true,
          slug: true,
          title: true,
          shortDescription: true,
          thumbnailUrl: true,
          status: true,
          publishedAt: true,
          modules: {
            orderBy: { position: "asc" },
            select: {
              lessons: {
                orderBy: { position: "asc" },
                select: {
                  id: true,
                  progress: {
                    where: { userId },
                    select: {
                      status: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  return enrollments.map((enrollment) => {
    const lessons = enrollment.course.modules.flatMap((module) => module.lessons);
    const completedLessons = lessons.filter(
      (lesson) => lesson.progress[0]?.status === "COMPLETED",
    ).length;

    return {
      id: enrollment.course.id,
      slug: enrollment.course.slug,
      title: enrollment.course.title,
      shortDescription: enrollment.course.shortDescription,
      thumbnailUrl: enrollment.course.thumbnailUrl,
      status: enrollment.course.status,
      publishedAt: enrollment.course.publishedAt,
      lessonCount: lessons.length,
      completedLessons,
      progressPercent:
        lessons.length === 0 ? 0 : Math.round((completedLessons / lessons.length) * 100),
    };
  });
}

export async function getCourseBySlugForUser(
  slug: string,
  userId: string,
  role: UserRole,
) {
  const course = await db.course.findUnique({
    where: { slug },
    include: {
      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      enrollments: {
        where: { userId },
        select: {
          status: true,
        },
        take: 1,
      },
      modules: {
        orderBy: { position: "asc" },
        include: {
          lessons: {
            orderBy: { position: "asc" },
            include: {
              materials: {
                orderBy: { position: "asc" },
                select: {
                  id: true,
                  title: true,
                  materialType: true,
                  mimeType: true,
                  sizeBytes: true,
                  position: true,
                },
              },
              progress: {
                where: { userId },
                select: {
                  status: true,
                  progressPercent: true,
                },
                take: 1,
              },
            },
          },
        },
      },
    },
  });

  if (!course) {
    return null;
  }

  const enrollmentStatus = course.enrollments[0]?.status;
  const canAccess = canViewCourse({
    role,
    courseStatus: course.status,
    enrollmentStatus,
  });

  if (!canAccess) {
    return null;
  }

  return {
    ...course,
    enrollmentStatus,
  };
}
