import Link from "next/link";

import { getSession } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { getManagedCourses } from "@/server/queries/admin/courses";

export default async function AdminCoursesPage() {
  const session = await getSession();
  if (!session?.user?.id) {
    return null;
  }

  const courses = await getManagedCourses(session.user.id, session.user.role);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white">
            Course management
          </h2>
          <p className="text-sm text-slate-300">
            Create and manage your curriculum, materials, and enrollments.
          </p>
        </div>
        <Link
          href="/admin/courses/new"
          className="inline-flex items-center justify-center rounded-full bg-emerald-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-emerald-400"
        >
          Create course
        </Link>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {courses.map((course) => (
          <Link
            key={course.id}
            href={`/admin/courses/${course.id}`}
            className="rounded-3xl border border-white/10 bg-white/5 p-6 transition hover:border-emerald-400/30"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-white">
                  {course.title}
                </h3>
                <p className="mt-1 text-sm text-slate-400">/{course.slug}</p>
              </div>
              <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300">
                {course.status}
              </span>
            </div>
            <p className="mt-4 text-sm leading-7 text-slate-300">
              {course.shortDescription ??
                course.description ??
                "No description yet."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs text-slate-400">
              <span>{course.moduleCount} modules</span>
              <span>{course.lessonCount} lessons</span>
              <span>{course.materialCount} materials</span>
              <span>{course.enrollmentCount} enrollments</span>
              <span>Updated {formatDate(course.updatedAt)}</span>
            </div>
          </Link>
        ))}
      </div>

      {courses.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-white/5 p-10 text-center text-slate-300">
          No courses yet. Create the first one to start the LMS catalog.
        </div>
      ) : null}
    </div>
  );
}
