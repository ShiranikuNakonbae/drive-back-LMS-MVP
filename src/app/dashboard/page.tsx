import Link from "next/link";
import { redirect } from "next/navigation";

import { CourseCard } from "@/components/courses/course-card";
import { getSession } from "@/lib/auth";
import { isPrivilegedRole } from "@/lib/permissions";
import { getDashboardCourses } from "@/server/queries/courses";
import { isOnboardingRequiredForRole } from "@/server/queries/app-config";

export default async function DashboardPage() {
  const session = await getSession();

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  if (
    isPrivilegedRole(session.user.role) &&
    (await isOnboardingRequiredForRole(session.user.role))
  ) {
    redirect("/onboarding");
  }

  const courses = await getDashboardCourses(session.user.id);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-12">
      <section className="flex flex-col justify-between gap-6 rounded-[2rem] border border-white/10 bg-white/5 p-8 lg:flex-row lg:items-end">
        <div className="space-y-3">
          <p className="text-sm uppercase tracking-[0.25em] text-emerald-300">
            Dashboard
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-white">
            Welcome back, {session.user.name ?? session.user.email}.
          </h1>
          <p className="max-w-2xl text-slate-300">
            Continue learning from your enrolled courses. Each material stays
            protected behind LMS access control even though the source files
            live in Google Drive.
          </p>
        </div>
      </section>

      {courses.length === 0 ? (
        <div className="rounded-[2rem] border border-dashed border-white/15 bg-white/5 p-10 text-center">
          <h2 className="text-2xl font-semibold text-white">No courses yet</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-300">
            Seed a course and enrollment with `npm run db:seed`, or create a
            course via the `POST /api/courses` endpoint as an instructor/admin.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10"
            >
              Back to overview
            </Link>
          </div>
        </div>
      ) : (
        <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </section>
      )}
    </div>
  );
}
