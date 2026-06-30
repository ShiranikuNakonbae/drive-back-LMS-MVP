import type { AppConfig, UserRole } from "@prisma/client";

import { db } from "@/lib/db";
import { isPrivilegedRole } from "@/lib/permissions";

function getDefaultAppConfig(): AppConfig {
  const now = new Date();

  return {
    id: "default",
    platformName: "Drive LMS",
    supportEmail: null,
    onboardingCompletedAt: null,
    onboardingCompletedByEmail: null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function getOrCreateAppConfig() {
  if (!process.env.DATABASE_URL) {
    return getDefaultAppConfig();
  }

  return db.appConfig.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
    },
  });
}

export async function isOnboardingRequiredForRole(
  role: UserRole | null | undefined,
) {
  if (!isPrivilegedRole(role)) {
    return false;
  }

  const config = await getOrCreateAppConfig();
  return !config.onboardingCompletedAt;
}

export async function getOnboardingState() {
  const config = await getOrCreateAppConfig();
  const courseCount = process.env.DATABASE_URL ? await db.course.count() : 0;

  return {
    config,
    courseCount,
    onboardingCompleted: Boolean(config.onboardingCompletedAt),
  };
}
