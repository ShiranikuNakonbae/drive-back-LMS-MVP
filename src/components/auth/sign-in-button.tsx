"use client";

import { signIn } from "next-auth/react";

import { Button } from "@/components/ui/button";

type SignInButtonProps = {
  callbackUrl?: string;
};

export function SignInButton({ callbackUrl = "/dashboard" }: SignInButtonProps) {
  return (
    <Button onClick={() => signIn("google", { callbackUrl })} className="w-full">
      Continue with Google
    </Button>
  );
}
