import { notFound } from "next/navigation";

import { AdminCourseEditor } from "@/components/admin/admin-course-editor";
import { getSession } from "@/lib/auth";
import { toJSONSafe } from "@/lib/utils";
import { getAdminCourseDetail } from "@/server/queries/admin/courses";
import { getEnrollmentCandidateUsers } from "@/server/queries/admin/users";

type AdminCourseDetailPageProps = {
  params: Promise<{
    courseId: string;
  }>;
};

export default async function AdminCourseDetailPage({ params }: AdminCourseDetailPageProps) {
  const session = await getSession();
  if (!session?.user?.id) {
    notFound();
  }

  const { courseId } = await params;
  const [course, users] = await Promise.all([
    getAdminCourseDetail(courseId, session.user.id, session.user.role),
    getEnrollmentCandidateUsers(),
  ]);

  if (!course) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-white">{course.title}</h2>
        <p className="text-sm text-slate-300">
          Manage curriculum structure, attach Drive materials, and enroll learners.
        </p>
      </div>
      <AdminCourseEditor
        course={toJSONSafe(course)}
        enrollmentCandidates={toJSONSafe(users)}
      />
    </div>
  );
}
