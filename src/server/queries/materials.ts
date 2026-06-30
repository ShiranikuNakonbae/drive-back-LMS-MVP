import type { UserRole } from "@prisma/client";

import { db } from "@/lib/db";
import { canAccessLessonMaterial } from "@/lib/permissions";

export async function getMaterialByIdForUser(
  materialId: string,
  userId: string,
  role: UserRole,
) {
  const material = await db.material.findUnique({
    where: { id: materialId },
    include: {
      lesson: {
        include: {
          module: {
            include: {
              course: {
                include: {
                  enrollments: {
                    where: { userId },
                    select: {
                      status: true,
                    },
                    take: 1,
                  },
                },
              },
            },
          },
          progress: {
            where: { userId },
            select: {
              status: true,
              progressPercent: true,
              lastPositionSeconds: true,
            },
            take: 1,
          },
        },
      },
    },
  });

  if (!material) {
    return null;
  }

  const enrollmentStatus = material.lesson.module.course.enrollments[0]?.status;
  const authorized = canAccessLessonMaterial({
    role,
    courseStatus: material.lesson.module.course.status,
    enrollmentStatus,
    isPreview: material.lesson.isPreview,
  });

  return {
    ...material,
    enrollmentStatus,
    authorized,
  };
}
