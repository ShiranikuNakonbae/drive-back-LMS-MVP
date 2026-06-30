"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

type OnboardingFormProps = {
  initialValues: {
    platformName: string;
    supportEmail: string | null;
    courseCount: number;
  };
};

export function OnboardingForm({ initialValues }: OnboardingFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="space-y-6 rounded-4xl border border-white/10 bg-white/5 p-8"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);

        startTransition(async () => {
          setError(null);

          const response = await fetch("/api/admin/onboarding", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              platformName: formData.get("platformName"),
              supportEmail: formData.get("supportEmail") || "",
              firstCourseTitle: formData.get("firstCourseTitle") || "",
              firstCourseSlug: formData.get("firstCourseSlug") || "",
              firstCourseDescription: formData.get("firstCourseDescription") || "",
              publishFirstCourse: formData.get("publishFirstCourse") === "on",
            }),
          });

          const data = await response.json().catch(() => null);
          if (!response.ok) {
            setError(data?.error ?? "Could not complete onboarding.");
            return;
          }

          if (data?.course?.id) {
            router.push(`/admin/courses/${data.course.id}`);
            router.refresh();
            return;
          }

          router.push("/admin");
          router.refresh();
        });
      }}
    >
      <div className="space-y-2">
        <h2 className="text-3xl font-semibold text-white">First-time setup</h2>
        <p className="max-w-3xl text-slate-300">
          Configure the LMS identity and optionally create your first course shell.
          Students can sign in immediately after this step, but instructors should
          finish linking Google Drive materials before launch.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <label className="space-y-2 text-sm">
          <span className="text-slate-300">Platform name</span>
          <input
            name="platformName"
            required
            defaultValue={initialValues.platformName}
            className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
          />
        </label>
        <label className="space-y-2 text-sm">
          <span className="text-slate-300">Support email</span>
          <input
            name="supportEmail"
            type="email"
            defaultValue={initialValues.supportEmail ?? ""}
            className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
          />
        </label>
      </div>

      <div className="rounded-3xl border border-white/10 bg-slate-950/40 p-6">
        <div className="space-y-2">
          <h3 className="text-xl font-semibold text-white">Optional first course</h3>
          <p className="text-sm text-slate-300">
            Current course count: {initialValues.courseCount}. If you leave the title blank,
            onboarding will finish without creating a course.
          </p>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <input
            name="firstCourseTitle"
            placeholder="Course title"
            className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-white outline-none focus:border-emerald-400/40"
          />
          <input
            name="firstCourseSlug"
            placeholder="course-slug"
            className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-white outline-none focus:border-emerald-400/40"
          />
          <textarea
            name="firstCourseDescription"
            rows={4}
            placeholder="Describe the first course"
            className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-white outline-none focus:border-emerald-400/40 lg:col-span-2"
          />
          <label className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-300 lg:col-span-2">
            <input name="publishFirstCourse" type="checkbox" className="accent-emerald-400" />
            Publish this first course immediately
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Finishing setup..." : "Complete setup"}
        </Button>
        {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      </div>
    </form>
  );
}
