import { AdminCourseForm } from "@/components/admin/admin-course-form";

export default function NewAdminCoursePage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-white">Create course</h2>
        <p className="text-sm text-slate-300">
          Start with a minimal course shell, then add modules, lessons, Drive materials, and enrollments.
        </p>
      </div>
      <AdminCourseForm mode="create" />
    </div>
  );
}
