import Link from "next/link";

import { getSession } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { getAdminDashboardData } from "@/server/queries/admin/dashboard";

export default async function AdminDashboardPage() {
  const session = await getSession();
  if (!session?.user?.id) {
    return null;
  }

  const data = await getAdminDashboardData(session.user.id, session.user.role);

  return (
    <div className="space-y-8">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {[
          ["Managed courses", data.metrics.courseCount],
          ["Published courses", data.metrics.publishedCourseCount],
          ["Users", data.metrics.userCount],
          ["Enrollments", data.metrics.enrollmentCount],
          ["Materials", data.metrics.materialCount],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-3xl border border-white/10 bg-white/5 p-6"
          >
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
              {label}
            </p>
            <p className="mt-3 text-3xl font-semibold text-white">{value}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-white">
                Recent courses
              </h2>
              <p className="text-sm text-slate-300">
                Operational view of your content catalog.
              </p>
            </div>
            <Link
              href="/admin/courses/new"
              className="inline-flex items-center justify-center rounded-full bg-emerald-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-emerald-400"
            >
              Create course
            </Link>
          </div>
          <div className="space-y-3">
            {data.recentCourses.map((course) => (
              <Link
                key={course.id}
                href={`/admin/courses/${course.id}`}
                className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/40 p-4 transition hover:border-emerald-400/30"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-white">{course.title}</p>
                    <p className="text-xs text-slate-400">/{course.slug}</p>
                  </div>
                  <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300">
                    {course.status}
                  </span>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-slate-400">
                  <span>{course.moduleCount} modules</span>
                  <span>{course.lessonCount} lessons</span>
                  <span>{course.materialCount} materials</span>
                  <span>{course.enrollmentCount} enrollments</span>
                </div>
              </Link>
            ))}
            {data.recentCourses.length === 0 ? (
              <p className="text-sm text-slate-400">No managed courses yet.</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <h2 className="text-2xl font-semibold text-white">Recent users</h2>
            <div className="mt-4 space-y-3">
              {data.recentUsers.map((user) => (
                <div
                  key={user.id}
                  className="rounded-2xl border border-white/10 bg-slate-950/40 p-4"
                >
                  <p className="font-medium text-white">
                    {user.name ?? user.email}
                  </p>
                  <p className="text-xs text-slate-400">
                    {user.email} · {user.role}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Joined {formatDate(user.createdAt)} · Last login{" "}
                    {formatDate(user.lastLoginAt)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <h2 className="text-2xl font-semibold text-white">
              Recent material access
            </h2>
            <div className="mt-4 space-y-3">
              {data.recentAccessLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-2xl border border-white/10 bg-slate-950/40 p-4"
                >
                  <p className="font-medium text-white">{log.material.title}</p>
                  <p className="text-xs text-slate-400">
                    {log.user.name ?? log.user.email} ·{" "}
                    {log.granted ? "granted" : "denied"}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {formatDate(log.createdAt)}
                  </p>
                </div>
              ))}
              {data.recentAccessLogs.length === 0 ? (
                <p className="text-sm text-slate-400">No access logs yet.</p>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
