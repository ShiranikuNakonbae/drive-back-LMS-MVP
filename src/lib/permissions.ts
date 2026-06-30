import { CourseStatus, EnrollmentStatus, UserRole } from "@prisma/client";

export function isAdminRole(role: UserRole | null | undefined) {
  return role === UserRole.ADMIN;
}

export function isInstructorRole(role: UserRole | null | undefined) {
  return role === UserRole.INSTRUCTOR;
}

export function isPrivilegedRole(role: UserRole | null | undefined) {
  return isAdminRole(role) || isInstructorRole(role);
}

export function hasActiveEnrollment(
  enrollmentStatus: EnrollmentStatus | null | undefined,
) {
  return enrollmentStatus === EnrollmentStatus.ACTIVE;
}

export function canViewCourse(args: {
  role: UserRole | null | undefined;
  courseStatus: CourseStatus;
  enrollmentStatus?: EnrollmentStatus | null;
}) {
  return (
    isPrivilegedRole(args.role) ||
    hasActiveEnrollment(args.enrollmentStatus) ||
    args.courseStatus === CourseStatus.PUBLISHED
  );
}

export function canAccessLessonMaterial(args: {
  role: UserRole | null | undefined;
  courseStatus: CourseStatus;
  enrollmentStatus?: EnrollmentStatus | null;
  isPreview: boolean;
}) {
  if (isPrivilegedRole(args.role)) {
    return true;
  }

  if (
    hasActiveEnrollment(args.enrollmentStatus) &&
    args.courseStatus === CourseStatus.PUBLISHED
  ) {
    return true;
  }

  return args.courseStatus === CourseStatus.PUBLISHED && args.isPreview;
}

export function canManageCourse(args: {
  role: UserRole | null | undefined;
  courseCreatedById?: string | null;
  currentUserId?: string | null;
}) {
  if (isAdminRole(args.role)) {
    return true;
  }

  return (
    isInstructorRole(args.role) &&
    !!args.courseCreatedById &&
    !!args.currentUserId &&
    args.courseCreatedById === args.currentUserId
  );
}
