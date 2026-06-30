"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

type AdminNavProps = {
  role: "ADMIN" | "INSTRUCTOR";
};

const items: Array<{
  href: string;
  label: string;
  roles: Array<"ADMIN" | "INSTRUCTOR">;
}> = [
  { href: "/admin", label: "Overview", roles: ["ADMIN", "INSTRUCTOR"] },
  { href: "/admin/courses", label: "Courses", roles: ["ADMIN", "INSTRUCTOR"] },
  { href: "/admin/users", label: "Users", roles: ["ADMIN"] },
];

export function AdminNav({ role }: AdminNavProps) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-wrap gap-3">
      {items
        .filter((item) => item.roles.includes(role))
        .map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "inline-flex items-center rounded-full border px-4 py-2 text-sm font-medium transition",
                active
                  ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                  : "border-white/10 bg-white/5 text-slate-300 hover:text-white",
              )}
            >
              {item.label}
            </Link>
          );
        })}
    </nav>
  );
}
