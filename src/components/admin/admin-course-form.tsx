"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

type AdminCourseFormProps = {
  mode: "create" | "edit";
  initialValues?: {
    id: string;
    title: string;
    slug: string;
    shortDescription: string | null;
    description: string | null;
    thumbnailUrl: string | null;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  };
};

export function AdminCourseForm({ mode, initialValues }: AdminCourseFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="space-y-5 rounded-3xl border border-white/10 bg-white/5 p-6"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);

        startTransition(async () => {
          setMessage(null);
          setError(null);

          const response = await fetch(
            mode === "create"
              ? "/api/admin/courses"
              : `/api/admin/courses/${initialValues?.id}`,
            {
              method: mode === "create" ? "POST" : "PATCH",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                title: formData.get("title"),
                slug: formData.get("slug"),
                shortDescription: formData.get("shortDescription") || null,
                description: formData.get("description") || null,
                thumbnailUrl: formData.get("thumbnailUrl") || null,
                status: formData.get("status"),
              }),
            },
          );

          const data = await response.json().catch(() => null);
          if (!response.ok) {
            setError(data?.error ?? "Could not save course.");
            return;
          }

          setMessage(mode === "create" ? "Course created." : "Course updated.");

          if (mode === "create" && data?.id) {
            router.push(`/admin/courses/${data.id}`);
            router.refresh();
            return;
          }

          router.refresh();
        });
      }}
    >
      <div className="grid gap-5 md:grid-cols-2">
        <label className="space-y-2 text-sm">
          <span className="text-slate-300">Title</span>
          <input
            name="title"
            required
            defaultValue={initialValues?.title}
            className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
          />
        </label>
        <label className="space-y-2 text-sm">
          <span className="text-slate-300">Slug</span>
          <input
            name="slug"
            required
            defaultValue={initialValues?.slug}
            className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
          />
        </label>
      </div>

      <label className="space-y-2 text-sm">
        <span className="text-slate-300">Short description</span>
        <input
          name="shortDescription"
          defaultValue={initialValues?.shortDescription ?? ""}
          className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
        />
      </label>

      <label className="space-y-2 text-sm">
        <span className="text-slate-300">Description</span>
        <textarea
          name="description"
          rows={5}
          defaultValue={initialValues?.description ?? ""}
          className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
        />
      </label>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="space-y-2 text-sm">
          <span className="text-slate-300">Thumbnail URL</span>
          <input
            name="thumbnailUrl"
            type="url"
            defaultValue={initialValues?.thumbnailUrl ?? ""}
            className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
          />
        </label>
        <label className="space-y-2 text-sm">
          <span className="text-slate-300">Status</span>
          <select
            name="status"
            defaultValue={initialValues?.status ?? "DRAFT"}
            className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
          >
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : mode === "create" ? "Create course" : "Save changes"}
        </Button>
        {message ? <p className="text-sm text-emerald-300">{message}</p> : null}
        {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      </div>
    </form>
  );
}
