import Link from "next/link";
import { EnrollmentStatus } from "@prisma/client";
import { notFound, redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/auth";
import { canAccessLessonMaterial, isPrivilegedRole } from "@/lib/permissions";
import { formatBytes, formatDate } from "@/lib/utils";
import { getCourseBySlugForUser } from "@/server/queries/courses";

type CoursePageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function CoursePage({ params }: CoursePageProps) {
  const session = await getSession();

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const { slug } = await params;

  const course = await getCourseBySlugForUser(
    slug,
    session.user.id,
    session.user.role,
  );

  if (!course) {
    notFound();
  }

  const isEnrolled =
    course.enrollmentStatus === EnrollmentStatus.ACTIVE ||
    isPrivilegedRole(session.user.role);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-12">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-300">
            <Link
              href="/dashboard"
              className="text-emerald-300 transition hover:text-emerald-200"
            >
              Dashboard
            </Link>
            <span>•</span>
            <span>Published {formatDate(course.publishedAt)}</span>
          </div>
          <div className="space-y-3">
            <h1 className="text-4xl font-semibold tracking-tight text-white">
              {course.title}
            </h1>
            <p className="max-w-3xl text-lg leading-8 text-slate-300">
              {course.description ??
                course.shortDescription ??
                "No description yet."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm text-slate-300">
            <span className="rounded-full border border-white/10 px-3 py-1">
              Instructor: {course.createdBy.name ?? course.createdBy.email}
            </span>
            <span className="rounded-full border border-white/10 px-3 py-1">
              {isEnrolled ? "Full access" : "Preview access only"}
            </span>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        {course.modules.map((module) => (
          <div
            key={module.id}
            className="rounded-[2rem] border border-white/10 bg-white/5 p-6"
          >
            <div className="mb-5 space-y-2">
              <p className="text-sm uppercase tracking-[0.25em] text-emerald-300">
                Module {module.position}
              </p>
              <h2 className="text-2xl font-semibold text-white">
                {module.title}
              </h2>
              {module.description ? (
                <p className="text-sm leading-7 text-slate-300">
                  {module.description}
                </p>
              ) : null}
            </div>

            <div className="space-y-4">
              {module.lessons.map((lesson) => {
                const canAccess = canAccessLessonMaterial({
                  role: session.user.role,
                  courseStatus: course.status,
                  enrollmentStatus: course.enrollmentStatus,
                  isPreview: lesson.isPreview,
                });

                return (
                  <div
                    key={lesson.id}
                    className="rounded-2xl border border-white/10 bg-slate-950/40 p-5"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-medium text-white">
                            {lesson.title}
                          </h3>
                          {lesson.isPreview ? (
                            <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-xs text-emerald-300">
                              Preview
                            </span>
                          ) : null}
                        </div>
                        {lesson.description ? (
                          <p className="max-w-3xl text-sm leading-7 text-slate-300">
                            {lesson.description}
                          </p>
                        ) : null}
                      </div>
                      <div className="text-sm text-slate-400">
                        {lesson.progress[0]?.progressPercent ?? 0}% complete
                      </div>
                    </div>

                    <div className="mt-4 space-y-3">
                      {lesson.materials.map((material) => (
                        <div
                          key={material.id}
                          className="flex flex-col gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-4 lg:flex-row lg:items-center lg:justify-between"
                        >
                          <div>
                            <p className="font-medium text-white">
                              {material.title}
                            </p>
                            <p className="text-sm text-slate-400">
                              {material.materialType} •{" "}
                              {formatBytes(material.sizeBytes)}
                            </p>
                          </div>
                          {canAccess ? (
                            <Link
                              href={`/materials/${material.id}`}
                              className="inline-flex items-center justify-center rounded-full bg-emerald-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-emerald-400"
                            >
                              Open material
                            </Link>
                          ) : (
                            <Button variant="secondary" disabled>
                              Enrollment required
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
