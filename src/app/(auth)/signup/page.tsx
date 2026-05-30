import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Sign up",
};

export default function SignupPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[460px] w-full rounded-xl" />}>
      <AuthForm mode="signup" />
    </Suspense>
  );
}
