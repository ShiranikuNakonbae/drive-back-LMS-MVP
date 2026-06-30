"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { AdminCourseForm } from "@/components/admin/admin-course-form";
import { Button } from "@/components/ui/button";
import { formatBytes, formatDate } from "@/lib/utils";

type EnrollmentCandidate = {
  id: string;
  name: string | null;
  email: string;
  role: "STUDENT" | "INSTRUCTOR" | "ADMIN";
};

type Material = {
  id: string;
  title: string;
  description: string | null;
  materialType: "VIDEO" | "PDF" | "DOCUMENT" | "SLIDES" | "AUDIO" | "OTHER";
  driveFileId: string;
  mimeType: string;
  sizeBytes: bigint | string | number | null;
  position: number;
};

type Lesson = {
  id: string;
  title: string;
  description: string | null;
  position: number;
  isPreview: boolean;
  materials: Material[];
};

type Module = {
  id: string;
  title: string;
  description: string | null;
  position: number;
  lessons: Lesson[];
};

type Enrollment = {
  id: string;
  status: "ACTIVE" | "COMPLETED" | "CANCELED";
  enrolledAt: string | Date;
  user: {
    id: string;
    name: string | null;
    email: string;
    role: "STUDENT" | "INSTRUCTOR" | "ADMIN";
  };
};

type AdminCourseEditorProps = {
  course: {
    id: string;
    title: string;
    slug: string;
    shortDescription: string | null;
    description: string | null;
    thumbnailUrl: string | null;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
    createdAt: string | Date;
    updatedAt: string | Date;
    publishedAt: string | Date | null;
    createdBy: {
      name: string | null;
      email: string;
    };
    modules: Module[];
    enrollments: Enrollment[];
    lessonCount: number;
    materialCount: number;
  };
  enrollmentCandidates: EnrollmentCandidate[];
};

async function handleApiAction<T>(input: RequestInfo, init: RequestInit) {
  const response = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;
  if (!response.ok) {
    throw new Error(data?.error ?? "Request failed.");
  }

  return data;
}

export function AdminCourseEditor({
  course,
  enrollmentCandidates,
}: AdminCourseEditorProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function run(task: () => Promise<void>) {
    startTransition(async () => {
      try {
        setFeedback(null);
        setError(null);
        await task();
        router.refresh();
      } catch (taskError) {
        setError(
          taskError instanceof Error ? taskError.message : "Unexpected error.",
        );
      }
    });
  }

  return (
    <div className="space-y-8">
      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <AdminCourseForm
          mode="edit"
          initialValues={{
            id: course.id,
            title: course.title,
            slug: course.slug,
            shortDescription: course.shortDescription,
            description: course.description,
            thumbnailUrl: course.thumbnailUrl,
            status: course.status,
          }}
        />

        <div className="space-y-4 rounded-3xl border border-white/10 bg-white/5 p-6">
          <h2 className="text-xl font-semibold text-white">Course health</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {[
              ["Modules", course.modules.length],
              ["Lessons", course.lessonCount],
              ["Materials", course.materialCount],
              ["Enrollments", course.enrollments.length],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-2xl border border-white/10 bg-slate-950/40 p-4"
              >
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                  {label}
                </p>
                <p className="mt-2 text-2xl font-semibold text-white">
                  {value}
                </p>
              </div>
            ))}
          </div>
          <div className="space-y-2 rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-sm text-slate-300">
            <p>Owner: {course.createdBy.name ?? course.createdBy.email}</p>
            <p>Created: {formatDate(course.createdAt)}</p>
            <p>Updated: {formatDate(course.updatedAt)}</p>
            <p>Published: {formatDate(course.publishedAt)}</p>
          </div>
          <Button
            variant="secondary"
            disabled={isPending}
            onClick={() => {
              if (
                !window.confirm("Delete this course and all nested content?")
              ) {
                return;
              }

              run(async () => {
                await handleApiAction(`/api/admin/courses/${course.id}`, {
                  method: "DELETE",
                });
                router.push("/admin/courses");
              });
            }}
          >
            Delete course
          </Button>
          {feedback ? (
            <p className="text-sm text-emerald-300">{feedback}</p>
          ) : null}
          {error ? <p className="text-sm text-rose-300">{error}</p> : null}
        </div>
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/5 p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-white">
              Modules & lessons
            </h2>
            <p className="text-sm text-slate-300">
              Build the curriculum and attach Google Drive materials.
            </p>
          </div>
        </div>

        <form
          className="mb-6 grid gap-4 rounded-2xl border border-white/10 bg-slate-950/40 p-4 lg:grid-cols-[1fr_1fr_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            run(async () => {
              await handleApiAction("/api/admin/modules", {
                method: "POST",
                body: JSON.stringify({
                  courseId: course.id,
                  title: formData.get("title"),
                  description: formData.get("description") || "",
                }),
              });
              event.currentTarget.reset();
              setFeedback("Module created.");
            });
          }}
        >
          <input
            name="title"
            required
            placeholder="New module title"
            className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
          />
          <input
            name="description"
            placeholder="Optional module description"
            className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
          />
          <Button type="submit" disabled={isPending}>
            Add module
          </Button>
        </form>

        <div className="space-y-5">
          {course.modules.map((module) => (
            <div
              key={module.id}
              className="rounded-3xl border border-white/10 bg-slate-950/35 p-5"
            >
              <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-start">
                <form
                  className="grid gap-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const formData = new FormData(event.currentTarget);
                    run(async () => {
                      await handleApiAction(`/api/admin/modules/${module.id}`, {
                        method: "PATCH",
                        body: JSON.stringify({
                          title: formData.get("title"),
                          description: formData.get("description") || null,
                          position: Number(formData.get("position")),
                        }),
                      });
                      setFeedback("Module updated.");
                    });
                  }}
                >
                  <div className="grid gap-3 md:grid-cols-[1fr_120px]">
                    <input
                      name="title"
                      defaultValue={module.title}
                      className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                    />
                    <input
                      name="position"
                      type="number"
                      min={1}
                      defaultValue={module.position}
                      className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                    />
                  </div>
                  <textarea
                    name="description"
                    rows={2}
                    defaultValue={module.description ?? ""}
                    className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                  />
                  <div className="flex flex-wrap gap-3">
                    <Button type="submit" disabled={isPending}>
                      Save module
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={isPending}
                      onClick={() => {
                        if (
                          !window.confirm(
                            "Delete this module and all nested lessons/materials?",
                          )
                        ) {
                          return;
                        }
                        run(async () => {
                          await handleApiAction(
                            `/api/admin/modules/${module.id}`,
                            {
                              method: "DELETE",
                            },
                          );
                          setFeedback("Module deleted.");
                        });
                      }}
                    >
                      Delete module
                    </Button>
                  </div>
                </form>

                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
                  <p>{module.lessons.length} lessons</p>
                </div>
              </div>

              <form
                className="mt-5 grid gap-3 rounded-2xl border border-dashed border-white/10 bg-white/[0.03] p-4 lg:grid-cols-[1.4fr_1fr_130px_130px_auto]"
                onSubmit={(event) => {
                  event.preventDefault();
                  const formData = new FormData(event.currentTarget);
                  run(async () => {
                    await handleApiAction("/api/admin/lessons", {
                      method: "POST",
                      body: JSON.stringify({
                        moduleId: module.id,
                        title: formData.get("title"),
                        description: formData.get("description") || "",
                        position: formData.get("position")
                          ? Number(formData.get("position"))
                          : undefined,
                        isPreview: formData.get("isPreview") === "on",
                      }),
                    });
                    event.currentTarget.reset();
                    setFeedback("Lesson created.");
                  });
                }}
              >
                <input
                  name="title"
                  required
                  placeholder="New lesson title"
                  className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                />
                <input
                  name="description"
                  placeholder="Lesson description"
                  className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                />
                <input
                  name="position"
                  type="number"
                  min={1}
                  placeholder="Position"
                  className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                />
                <label className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-slate-300">
                  <input
                    name="isPreview"
                    type="checkbox"
                    className="accent-emerald-400"
                  />
                  Preview
                </label>
                <Button type="submit" disabled={isPending}>
                  Add lesson
                </Button>
              </form>

              <div className="mt-5 space-y-4">
                {module.lessons.map((lesson) => (
                  <div
                    key={lesson.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                  >
                    <form
                      className="grid gap-3"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const formData = new FormData(event.currentTarget);
                        run(async () => {
                          await handleApiAction(
                            `/api/admin/lessons/${lesson.id}`,
                            {
                              method: "PATCH",
                              body: JSON.stringify({
                                title: formData.get("title"),
                                description:
                                  formData.get("description") || null,
                                position: Number(formData.get("position")),
                                isPreview: formData.get("isPreview") === "on",
                              }),
                            },
                          );
                          setFeedback("Lesson updated.");
                        });
                      }}
                    >
                      <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr_120px_130px_auto] lg:items-center">
                        <input
                          name="title"
                          defaultValue={lesson.title}
                          className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                        />
                        <input
                          name="description"
                          defaultValue={lesson.description ?? ""}
                          className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                        />
                        <input
                          name="position"
                          type="number"
                          min={1}
                          defaultValue={lesson.position}
                          className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                        />
                        <label className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-slate-300">
                          <input
                            name="isPreview"
                            type="checkbox"
                            defaultChecked={lesson.isPreview}
                            className="accent-emerald-400"
                          />
                          Preview
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <Button type="submit" disabled={isPending}>
                            Save
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            disabled={isPending}
                            onClick={() => {
                              if (
                                !window.confirm(
                                  "Delete this lesson and all materials?",
                                )
                              ) {
                                return;
                              }
                              run(async () => {
                                await handleApiAction(
                                  `/api/admin/lessons/${lesson.id}`,
                                  {
                                    method: "DELETE",
                                  },
                                );
                                setFeedback("Lesson deleted.");
                              });
                            }}
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    </form>

                    <form
                      className="mt-4 grid gap-3 rounded-2xl border border-dashed border-white/10 bg-slate-950/40 p-4 lg:grid-cols-6"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const formData = new FormData(event.currentTarget);
                        run(async () => {
                          await handleApiAction("/api/admin/materials", {
                            method: "POST",
                            body: JSON.stringify({
                              lessonId: lesson.id,
                              title: formData.get("title"),
                              description: formData.get("description") || "",
                              materialType: formData.get("materialType"),
                              driveFileId: formData.get("driveFileId"),
                              mimeType: formData.get("mimeType"),
                              sizeBytes: formData.get("sizeBytes") || undefined,
                              position: formData.get("position")
                                ? Number(formData.get("position"))
                                : undefined,
                            }),
                          });
                          event.currentTarget.reset();
                          setFeedback("Material linked.");
                        });
                      }}
                    >
                      <input
                        name="title"
                        required
                        placeholder="Material title"
                        className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                      />
                      <input
                        name="description"
                        placeholder="Description"
                        className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                      />
                      <select
                        name="materialType"
                        defaultValue="PDF"
                        className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                      >
                        <option value="VIDEO">Video</option>
                        <option value="PDF">PDF</option>
                        <option value="DOCUMENT">Document</option>
                        <option value="SLIDES">Slides</option>
                        <option value="AUDIO">Audio</option>
                        <option value="OTHER">Other</option>
                      </select>
                      <input
                        name="driveFileId"
                        required
                        placeholder="Google Drive file ID"
                        className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                      />
                      <input
                        name="mimeType"
                        required
                        placeholder="application/pdf"
                        className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                      />
                      <Button type="submit" disabled={isPending}>
                        Attach material
                      </Button>
                      <input
                        name="sizeBytes"
                        placeholder="Size bytes"
                        className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40 lg:col-span-2"
                      />
                      <input
                        name="position"
                        type="number"
                        min={0}
                        placeholder="Position"
                        className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                      />
                    </form>

                    <div className="mt-4 space-y-3">
                      {lesson.materials.map((material) => (
                        <form
                          key={material.id}
                          className="grid gap-3 rounded-2xl border border-white/10 bg-slate-950/40 p-4 lg:grid-cols-[1.2fr_1fr_140px_1fr_1fr_110px_auto] lg:items-center"
                          onSubmit={(event) => {
                            event.preventDefault();
                            const formData = new FormData(event.currentTarget);
                            run(async () => {
                              await handleApiAction(
                                `/api/admin/materials/${material.id}`,
                                {
                                  method: "PATCH",
                                  body: JSON.stringify({
                                    title: formData.get("title"),
                                    description:
                                      formData.get("description") || null,
                                    materialType: formData.get("materialType"),
                                    driveFileId: formData.get("driveFileId"),
                                    mimeType: formData.get("mimeType"),
                                    sizeBytes:
                                      formData.get("sizeBytes") || null,
                                    position: Number(formData.get("position")),
                                  }),
                                },
                              );
                              setFeedback("Material updated.");
                            });
                          }}
                        >
                          <input
                            name="title"
                            defaultValue={material.title}
                            className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                          />
                          <input
                            name="description"
                            defaultValue={material.description ?? ""}
                            className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                          />
                          <select
                            name="materialType"
                            defaultValue={material.materialType}
                            className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                          >
                            <option value="VIDEO">Video</option>
                            <option value="PDF">PDF</option>
                            <option value="DOCUMENT">Document</option>
                            <option value="SLIDES">Slides</option>
                            <option value="AUDIO">Audio</option>
                            <option value="OTHER">Other</option>
                          </select>
                          <input
                            name="driveFileId"
                            defaultValue={material.driveFileId}
                            className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                          />
                          <input
                            name="mimeType"
                            defaultValue={material.mimeType}
                            className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                          />
                          <input
                            name="position"
                            type="number"
                            min={0}
                            defaultValue={material.position}
                            className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                          />
                          <div className="flex flex-wrap gap-2">
                            <Button type="submit" disabled={isPending}>
                              Save
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              disabled={isPending}
                              onClick={() => {
                                if (
                                  !window.confirm("Delete this material link?")
                                ) {
                                  return;
                                }
                                run(async () => {
                                  await handleApiAction(
                                    `/api/admin/materials/${material.id}`,
                                    {
                                      method: "DELETE",
                                    },
                                  );
                                  setFeedback("Material deleted.");
                                });
                              }}
                            >
                              Delete
                            </Button>
                          </div>
                          <input
                            name="sizeBytes"
                            defaultValue={material.sizeBytes?.toString() ?? ""}
                            placeholder="Bytes"
                            className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40 lg:col-span-2"
                          />
                          <div className="text-sm text-slate-400 lg:col-span-5">
                            {formatBytes(
                              material.sizeBytes as string | number | null,
                            )}
                          </div>
                        </form>
                      ))}
                      {lesson.materials.length === 0 ? (
                        <p className="text-sm text-slate-400">
                          No materials attached yet.
                        </p>
                      ) : null}
                    </div>
                  </div>
                ))}

                {module.lessons.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    No lessons in this module yet.
                  </p>
                ) : null}
              </div>
            </div>
          ))}

          {course.modules.length === 0 ? (
            <p className="text-sm text-slate-400">
              Create your first module to start building the curriculum.
            </p>
          ) : null}
        </div>
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/5 p-6">
        <div className="mb-5">
          <h2 className="text-2xl font-semibold text-white">Enrollments</h2>
          <p className="text-sm text-slate-300">
            Assign students or instructors to this course.
          </p>
        </div>

        <form
          className="grid gap-4 rounded-2xl border border-white/10 bg-slate-950/40 p-4 lg:grid-cols-[1fr_180px_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            run(async () => {
              await handleApiAction("/api/admin/enrollments", {
                method: "POST",
                body: JSON.stringify({
                  courseId: course.id,
                  userId: formData.get("userId"),
                  status: formData.get("status"),
                }),
              });
              event.currentTarget.reset();
              setFeedback("Enrollment saved.");
            });
          }}
        >
          <select
            name="userId"
            required
            className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
            defaultValue=""
          >
            <option value="" disabled>
              Select user to enroll
            </option>
            {enrollmentCandidates.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name ?? user.email} · {user.role}
              </option>
            ))}
          </select>
          <select
            name="status"
            defaultValue="ACTIVE"
            className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
          >
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELED">Canceled</option>
          </select>
          <Button type="submit" disabled={isPending}>
            Add enrollment
          </Button>
        </form>

        <div className="mt-5 space-y-3">
          {course.enrollments.map((enrollment) => (
            <div
              key={enrollment.id}
              className="grid gap-3 rounded-2xl border border-white/10 bg-slate-950/40 p-4 lg:grid-cols-[1fr_180px_auto_auto] lg:items-center"
            >
              <div>
                <p className="font-medium text-white">
                  {enrollment.user.name ?? enrollment.user.email}
                </p>
                <p className="text-sm text-slate-400">
                  {enrollment.user.email} · {enrollment.user.role} · enrolled{" "}
                  {formatDate(enrollment.enrolledAt)}
                </p>
              </div>
              <select
                defaultValue={enrollment.status}
                className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none focus:border-emerald-400/40"
                onChange={(event) => {
                  const status = event.target.value;
                  run(async () => {
                    await handleApiAction(
                      `/api/admin/enrollments/${enrollment.id}`,
                      {
                        method: "PATCH",
                        body: JSON.stringify({ status }),
                      },
                    );
                    setFeedback("Enrollment updated.");
                  });
                }}
              >
                <option value="ACTIVE">Active</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELED">Canceled</option>
              </select>
              <a
                href={`/courses/${course.slug}`}
                className="inline-flex items-center justify-center rounded-full border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:text-white"
              >
                View course
              </a>
              <Button
                variant="secondary"
                disabled={isPending}
                onClick={() => {
                  if (!window.confirm("Remove this enrollment?")) {
                    return;
                  }
                  run(async () => {
                    await handleApiAction(
                      `/api/admin/enrollments/${enrollment.id}`,
                      {
                        method: "DELETE",
                      },
                    );
                    setFeedback("Enrollment removed.");
                  });
                }}
              >
                Remove
              </Button>
            </div>
          ))}
          {course.enrollments.length === 0 ? (
            <p className="text-sm text-slate-400">No enrollments yet.</p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
