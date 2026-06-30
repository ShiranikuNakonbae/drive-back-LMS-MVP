import { redirect } from "next/navigation";

import { SignInButton } from "@/components/auth/sign-in-button";
import { getSession } from "@/lib/auth";
import { isPrivilegedRole } from "@/lib/permissions";
import { isOnboardingRequiredForRole } from "@/server/queries/app-config";

export default async function SignInPage() {
  const session = await getSession();

  if (session) {
    const requiresOnboarding = isPrivilegedRole(session.user.role)
      ? await isOnboardingRequiredForRole(session.user.role)
      : false;

    redirect(requiresOnboarding ? "/onboarding" : "/dashboard");
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-80px)] w-full max-w-6xl items-center px-6 py-16">
      <div className="grid w-full gap-10 lg:grid-cols-2 lg:items-center">
        <div className="space-y-5">
          <p className="text-sm uppercase tracking-[0.3em] text-emerald-300">
            Student access
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Sign in with Google to access your learning workspace.
          </h1>
          <p className="max-w-xl text-lg leading-8 text-slate-300">
            Your LMS account is created and managed through Google identity,
            while course authorization and Google Drive material delivery are
            enforced inside the application.
          </p>
        </div>

        <div className="mx-auto w-full max-w-md rounded-[2rem] border border-white/10 bg-white/5 p-8">
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-semibold text-white">Continue</h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Use the Google account associated with your student profile.
              </p>
            </div>
            <SignInButton />
          </div>
        </div>
      </div>
    </div>
  );
}
