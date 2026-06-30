"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

type UserRecord = {
  id: string;
  email: string;
  name: string | null;
  role: "STUDENT" | "INSTRUCTOR" | "ADMIN";
  createdAt: string | Date;
  lastLoginAt: string | Date | null;
  courses: Array<{
    id: string;
    status: "ACTIVE" | "COMPLETED" | "CANCELED";
    course: {
      id: string;
      title: string;
      slug: string;
      status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
    };
  }>;
  lessonProgress: Array<{
    id: string;
    status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
  }>;
};

type AdminUserTableProps = {
  users: UserRecord[];
};

export function AdminUserTable({ users }: AdminUserTableProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/5">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/10 text-sm">
            <thead className="bg-slate-950/40 text-left text-slate-300">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Enrollments</th>
                <th className="px-4 py-3 font-medium">Progress records</th>
                <th className="px-4 py-3 font-medium">Joined</th>
                <th className="px-4 py-3 font-medium">Last login</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {users.map((user) => (
                <tr key={user.id} className="align-top text-slate-300">
                  <td className="px-4 py-4">
                    <p className="font-medium text-white">{user.name ?? user.email}</p>
                    <p className="text-xs text-slate-400">{user.email}</p>
                  </td>
                  <td className="px-4 py-4">
                    <select
                      defaultValue={user.role}
                      className="rounded-2xl border border-white/10 bg-slate-950/60 px-3 py-2 text-white outline-none focus:border-emerald-400/40"
                      onChange={(event) => {
                        const role = event.target.value;
                        startTransition(async () => {
                          setError(null);
                          const response = await fetch(`/api/admin/users/${user.id}`, {
                            method: "PATCH",
                            headers: {
                              "Content-Type": "application/json",
                            },
                            body: JSON.stringify({ role }),
                          });
                          const data = await response.json().catch(() => null);
                          if (!response.ok) {
                            setError(data?.error ?? "Could not update role.");
                            return;
                          }
                          router.refresh();
                        });
                      }}
                    >
                      <option value="STUDENT">Student</option>
                      <option value="INSTRUCTOR">Instructor</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </td>
                  <td className="px-4 py-4">
                    <div className="space-y-2">
                      {user.courses.slice(0, 3).map((enrollment) => (
                        <p key={enrollment.id} className="text-xs text-slate-400">
                          {enrollment.course.title} · {enrollment.status}
                        </p>
                      ))}
                      {user.courses.length > 3 ? (
                        <p className="text-xs text-slate-500">+{user.courses.length - 3} more</p>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-4">{user.lessonProgress.length}</td>
                  <td className="px-4 py-4 text-xs text-slate-400">{formatDate(user.createdAt)}</td>
                  <td className="px-4 py-4 text-xs text-slate-400">{formatDate(user.lastLoginAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="flex justify-end">
        <Button variant="secondary" disabled={isPending} onClick={() => router.refresh()}>
          Refresh
        </Button>
      </div>
    </div>
  );
}
