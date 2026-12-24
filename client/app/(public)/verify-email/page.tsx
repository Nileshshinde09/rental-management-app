import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyEmailPanel } from "@/components/auth/verify-email-panel";

export const metadata: Metadata = {
  title: "Verify email",
  description: "Verify your Tenancy email address.",
};

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="h-64" />}>
      <VerifyEmailPanel />
    </Suspense>
  );
}