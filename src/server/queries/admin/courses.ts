import type { UserRole } from "@prisma/client";

import { db } from "@/lib/db";
import { canManageCourse, isAdminRole } from "@/lib/permissions";

function getCourseWhere(userId: string, role: UserRole) {
  return isAdminRole(role) ? {} : { createdById: userId };
}

export async function getManagedCourses(userId: string, role: UserRole) {
  const courses = await db.course.findMany({
    where: getCourseWhere(userId, role),
    orderBy: { updatedAt: "desc" },
    include: {
      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      modules: {
        include: {
          lessons: {
            include: {
              materials: true,
            },
          },
        },
      },
      enrollments: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
    },
  });

  return courses.map((course) => ({
    ...course,
    moduleCount: course.modules.length,
    lessonCount: course.modules.reduce((sum, module) => sum + module.lessons.length, 0),
    materialCount: course.modules.reduce(
      (sum, module) =>
        sum + module.lessons.reduce((lessonSum, lesson) => lessonSum + lesson.materials.length, 0),
      0,
    ),
    enrollmentCount: course.enrollments.length,
  }));
}

export async function getAdminCourseDetail(courseId: string, userId: string, role: UserRole) {
  const course = await db.course.findUnique({
    where: { id: courseId },
    include: {
      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      modules: {
        orderBy: { position: "asc" },
        include: {
          lessons: {
            orderBy: { position: "asc" },
            include: {
              materials: {
                orderBy: { position: "asc" },
              },
              progress: {
                select: {
                  id: true,
                },
              },
            },
          },
        },
      },
      enrollments: {
        orderBy: { enrolledAt: "desc" },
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
      },
    },
  });

  if (!course) {
    return null;
  }

  if (
    !canManageCourse({
      role,
      courseCreatedById: course.createdById,
      currentUserId: userId,
    })
  ) {
    return null;
  }

  return {
    ...course,
    lessonCount: course.modules.reduce((sum, module) => sum + module.lessons.length, 0),
    materialCount: course.modules.reduce(
      (sum, module) =>
        sum + module.lessons.reduce((lessonSum, lesson) => lessonSum + lesson.materials.length, 0),
      0,
    ),
  };
}
