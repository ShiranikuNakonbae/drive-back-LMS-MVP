import Link from "next/link";

import { getSession } from "@/lib/auth";

export default async function HomePage() {
  const session = await getSession();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-6 py-16">
      <section className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
        <div className="space-y-6">
          <div className="inline-flex rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs uppercase tracking-[0.25em] text-emerald-300">
            Production-ready startup MVP
          </div>
          <div className="space-y-4">
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-white sm:text-6xl">
              Google-authenticated LMS with protected Google Drive materials.
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-slate-300">
              This app is designed as a scalable modular monolith: students sign
              in with Google, enroll in courses, and access learning materials
              that remain stored in Google Drive but are only delivered through
              LMS authorization.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href={session ? "/dashboard" : "/sign-in"}
              className="inline-flex items-center justify-center rounded-full bg-emerald-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-emerald-400"
            >
              {session ? "Open dashboard" : "Sign in with Google"}
            </Link>
            <Link
              href="/architecture"
              className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10"
            >
              Review architecture
            </Link>
          </div>
        </div>

        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8 shadow-2xl shadow-emerald-500/5">
          <div className="space-y-6">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-slate-400">
                System design
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-white">
                Minimal today. Ready to scale tomorrow.
              </h2>
            </div>
            <ul className="space-y-4 text-sm leading-7 text-slate-300">
              <li>
                • Next.js app router for UI and API in one deployable unit.
              </li>
              <li>
                • Prisma + PostgreSQL for identity, enrollments, progress, and
                content metadata.
              </li>
              <li>• Google OAuth for student authentication.</li>
              <li>
                • Google Drive API proxy so files are never exposed as public
                Drive links.
              </li>
              <li>• Short-lived access tokens on material delivery routes.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        {[
          {
            title: "Identity",
            body: "Google login provisions users into the LMS while the LMS remains the source of authorization truth.",
          },
          {
            title: "Learning model",
            body: "Courses are composed of modules, lessons, and Drive-backed materials with enrollment-aware access control.",
          },
          {
            title: "Scale path",
            body: "The media route can later move behind Redis, workers, object storage, and CDN without changing product UX.",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-3xl border border-white/10 bg-white/5 p-6"
          >
            <h3 className="text-lg font-semibold text-white">{item.title}</h3>
            <p className="mt-3 text-sm leading-7 text-slate-300">{item.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
