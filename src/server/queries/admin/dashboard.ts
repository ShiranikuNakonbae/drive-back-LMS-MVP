import type { UserRole } from "@prisma/client";

import { db } from "@/lib/db";
import { isAdminRole } from "@/lib/permissions";

export async function getAdminDashboardData(userId: string, role: UserRole) {
  const courseWhere = isAdminRole(role) ? {} : { createdById: userId };

  const [courseCount, publishedCourseCount, userCount, enrollmentCount, materialCount, recentCourses, recentUsers, recentAccessLogs] =
    await Promise.all([
      db.course.count({ where: courseWhere }),
      db.course.count({ where: { ...courseWhere, status: "PUBLISHED" } }),
      db.user.count(),
      db.enrollment.count(),
      db.material.count({
        where: isAdminRole(role)
          ? undefined
          : {
              lesson: {
                module: {
                  course: courseWhere,
                },
              },
            },
      }),
      db.course.findMany({
        where: courseWhere,
        orderBy: { updatedAt: "desc" },
        take: 6,
        include: {
          modules: {
            include: {
              lessons: {
                include: {
                  materials: true,
                },
              },
            },
          },
          enrollments: true,
        },
      }),
      db.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          lastLoginAt: true,
        },
      }),
      db.materialAccessLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        where: isAdminRole(role)
          ? undefined
          : {
              material: {
                lesson: {
                  module: {
                    course: courseWhere,
                  },
                },
              },
            },
        include: {
          user: {
            select: {
              name: true,
              email: true,
            },
          },
          material: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      }),
    ]);

  return {
    metrics: {
      courseCount,
      publishedCourseCount,
      userCount,
      enrollmentCount,
      materialCount,
    },
    recentCourses: recentCourses.map((course) => ({
      id: course.id,
      title: course.title,
      slug: course.slug,
      status: course.status,
      updatedAt: course.updatedAt,
      moduleCount: course.modules.length,
      lessonCount: course.modules.reduce((sum, module) => sum + module.lessons.length, 0),
      materialCount: course.modules.reduce(
        (sum, module) =>
          sum + module.lessons.reduce((lessonSum, lesson) => lessonSum + lesson.materials.length, 0),
        0,
      ),
      enrollmentCount: course.enrollments.length,
    })),
    recentUsers,
    recentAccessLogs,
  };
}
