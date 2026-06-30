export default function ArchitecturePage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-12">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8">
        <p className="text-sm uppercase tracking-[0.25em] text-emerald-300">Architecture</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white">
          Production-ready LMS MVP architecture
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-300">
          The product is built as a modular monolith so a small team can ship quickly,
          while still preserving clean seams for future scale. Authentication uses
          Google, authorization lives inside the LMS, and files remain stored in Google
          Drive but are delivered only through protected LMS routes.
        </p>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
          <h2 className="text-xl font-semibold text-white">System architecture</h2>
          <ul className="mt-4 space-y-3 text-sm leading-7 text-slate-300">
            <li>• Next.js App Router for UI + API in one deployment unit.</li>
            <li>• Prisma + PostgreSQL for user, course, enrollment, and progress data.</li>
            <li>• NextAuth with Google OAuth for sign-in.</li>
            <li>• Google Drive API proxy for protected material streaming.</li>
            <li>• Short-lived access token on the media route to reduce replay risk.</li>
          </ul>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
          <h2 className="text-xl font-semibold text-white">Scale path</h2>
          <ul className="mt-4 space-y-3 text-sm leading-7 text-slate-300">
            <li>• Add Redis for rate limiting and metadata caching.</li>
            <li>• Add workers for Drive sync and analytics rollups.</li>
            <li>• Move hot media delivery behind object storage and CDN.</li>
            <li>• Keep Google Drive as source-of-truth for uploaded materials.</li>
            <li>• Split media delivery into a dedicated service only when necessary.</li>
          </ul>
        </div>
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/5 p-6">
        <h2 className="text-xl font-semibold text-white">Database schema</h2>
        <p className="mt-3 text-sm leading-7 text-slate-300">
          Core entities are `User`, `Course`, `Module`, `Lesson`, `Material`,
          `Enrollment`, `LessonProgress`, and `MaterialAccessLog`, alongside the
          standard authentication tables for accounts and sessions.
        </p>
      </section>
    </div>
  );
}
