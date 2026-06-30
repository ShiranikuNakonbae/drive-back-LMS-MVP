import { redirect } from "next/navigation";

import { OnboardingForm } from "@/components/onboarding/onboarding-form";
import { getSession } from "@/lib/auth";
import { isPrivilegedRole } from "@/lib/permissions";
import { getOnboardingState } from "@/server/queries/app-config";

export default async function OnboardingPage() {
  const session = await getSession();

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  if (!isPrivilegedRole(session.user.role)) {
    redirect("/dashboard");
  }

  const { config, courseCount, onboardingCompleted } = await getOnboardingState();

  if (onboardingCompleted) {
    redirect("/admin");
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-12">
      <section className="rounded-4xl border border-white/10 bg-white/5 p-8">
        <p className="text-sm uppercase tracking-[0.25em] text-emerald-300">
          Onboarding
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white">
          Finish initial LMS setup
        </h1>
        <p className="mt-4 max-w-3xl text-slate-300">
          Your seeded admin account is active. Complete the first-time configuration
          to name the platform, set a support contact, and optionally create your
          first course workspace.
        </p>
      </section>

      <OnboardingForm
        initialValues={{
          platformName: config.platformName,
          supportEmail: config.supportEmail,
          courseCount,
        }}
      />
    </div>
  );
}
