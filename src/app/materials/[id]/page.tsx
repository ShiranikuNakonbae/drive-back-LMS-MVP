import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ProgressForm } from "@/components/materials/progress-form";
import { MaterialViewer } from "@/components/materials/material-viewer";
import { getSession } from "@/lib/auth";
import { formatBytes } from "@/lib/utils";
import { getMaterialByIdForUser } from "@/server/queries/materials";
import { createMaterialAccessToken } from "@/server/services/material-access";

type MaterialPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function MaterialPage({ params }: MaterialPageProps) {
  const session = await getSession();

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const { id } = await params;

  const material = await getMaterialByIdForUser(
    id,
    session.user.id,
    session.user.role,
  );

  if (!material || !material.authorized) {
    notFound();
  }

  const { token, expiresAt } = await createMaterialAccessToken(
    session.user.id,
    material.id,
  );
  const contentUrl = `/api/materials/${material.id}/content?token=${encodeURIComponent(token)}`;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-12">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-400">
              <Link
                href="/dashboard"
                className="text-emerald-300 transition hover:text-emerald-200"
              >
                Dashboard
              </Link>
              <span>•</span>
              <Link
                href={`/courses/${material.lesson.module.course.slug}`}
                className="text-emerald-300 transition hover:text-emerald-200"
              >
                {material.lesson.module.course.title}
              </Link>
            </div>
            <h1 className="text-4xl font-semibold tracking-tight text-white">
              {material.title}
            </h1>
            <p className="max-w-3xl text-slate-300">
              {material.description ??
                material.lesson.description ??
                "Protected LMS material."}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-300">
            <p>{material.materialType}</p>
            <p>{formatBytes(material.sizeBytes)}</p>
            <p>Token expires {expiresAt.toLocaleTimeString()}</p>
          </div>
        </div>
      </section>

      <MaterialViewer
        title={material.title}
        materialType={material.materialType}
        mimeType={material.mimeType}
        contentUrl={contentUrl}
      />

      <ProgressForm
        lessonId={material.lesson.id}
        initialCompleted={material.lesson.progress[0]?.status === "COMPLETED"}
      />
    </div>
  );
}
