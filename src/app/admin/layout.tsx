import type { ReactNode } from "react";
import { redirect } from "next/navigation";

import { AdminNav } from "@/components/admin/admin-nav";
import { getSession } from "@/lib/auth";
import { isPrivilegedRole } from "@/lib/permissions";
import { isOnboardingRequiredForRole } from "@/server/queries/app-config";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getSession();

  if (!session?.user?.id || !isPrivilegedRole(session.user.role)) {
    redirect("/dashboard");
  }

  if (await isOnboardingRequiredForRole(session.user.role)) {
    redirect("/onboarding");
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-12">
      <section className="flex flex-col gap-6 rounded-4xl border border-white/10 bg-white/5 p-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <p className="text-sm uppercase tracking-[0.25em] text-emerald-300">
            Admin workspace
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-white">
            Manage courses, content, enrollments, and operations.
          </h1>
          <p className="max-w-3xl text-slate-300">
            Instructors can manage their own courses. Admins can manage all
            courses and user roles.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-300">
          Signed in as {session.user.email} · {session.user.role}
        </div>
      </section>

      <AdminNav role={session.user.role} />
      {children}
    </div>
  );
}
