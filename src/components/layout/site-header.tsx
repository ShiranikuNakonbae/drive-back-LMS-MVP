import Link from "next/link";

import { SignOutButton } from "@/components/layout/sign-out-button";
import { getSession } from "@/lib/auth";
import { isPrivilegedRole } from "@/lib/permissions";
import { getOrCreateAppConfig } from "@/server/queries/app-config";

export async function SiteHeader() {
  const [session, config] = await Promise.all([
    getSession(),
    getOrCreateAppConfig(),
  ]);

  return (
    <header className="border-b border-white/10 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
        <Link
          href="/"
          className="text-sm font-semibold tracking-wide text-white"
        >
          {config.platformName}
        </Link>

        <nav className="flex items-center gap-4 text-sm text-slate-300">
          <Link href="/" className="transition hover:text-white">
            Home
          </Link>
          {session ? (
            <>
              <Link href="/dashboard" className="transition hover:text-white">
                Dashboard
              </Link>
              {isPrivilegedRole(session.user.role) ? (
                <Link href="/admin" className="transition hover:text-white">
                  Admin
                </Link>
              ) : null}
              <div className="hidden text-xs text-slate-400 sm:block">
                {session.user.email}
              </div>
              <SignOutButton />
            </>
          ) : (
            <Link href="/sign-in" className="transition hover:text-white">
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
