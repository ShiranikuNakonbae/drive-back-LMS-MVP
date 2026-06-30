import type { UserRole } from "@prisma/client";
import { UserRole as PrismaUserRole } from "@prisma/client";

import { db } from "@/lib/db";
import { isAdminRole } from "@/lib/permissions";

export async function getAdminUsers(currentUserRole: UserRole) {
  if (!isAdminRole(currentUserRole)) {
    return [];
  }

  return db.user.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      courses: {
        include: {
          course: {
            select: {
              id: true,
              title: true,
              slug: true,
              status: true,
            },
          },
        },
      },
      lessonProgress: {
        select: {
          id: true,
          status: true,
        },
      },
    },
  });
}

export async function getEnrollmentCandidateUsers() {
  return db.user.findMany({
    where: {
      role: {
        in: [PrismaUserRole.STUDENT, PrismaUserRole.INSTRUCTOR],
      },
    },
    orderBy: [{ role: "asc" }, { email: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });
}
