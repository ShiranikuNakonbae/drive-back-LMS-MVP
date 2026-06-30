import Link from "next/link";

import { formatDate } from "@/lib/utils";

type CourseCardProps = {
  course: {
    slug: string;
    title: string;
    shortDescription: string | null;
    publishedAt: Date | null;
    lessonCount: number;
    completedLessons: number;
    progressPercent: number;
  };
};

export function CourseCard({ course }: CourseCardProps) {
  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group rounded-3xl border border-white/10 bg-white/5 p-6 transition hover:border-emerald-400/40 hover:bg-white/8"
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.2em] text-emerald-300">
            Published {formatDate(course.publishedAt)}
          </p>
          <h3 className="text-xl font-semibold text-white transition group-hover:text-emerald-300">
            {course.title}
          </h3>
          <p className="text-sm leading-6 text-slate-300">
            {course.shortDescription ?? "No description provided yet."}
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm text-slate-300">
            <span>
              {course.completedLessons}/{course.lessonCount} lessons complete
            </span>
            <span>{course.progressPercent}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/10">
            <div
              className="h-2 rounded-full bg-emerald-400 transition-all"
              style={{ width: `${course.progressPercent}%` }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}
