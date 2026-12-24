import type { Metadata } from "next";
import { Suspense } from "react";
import { AcceptInvitationPanel } from "@/components/auth/accept-invitation-panel";

export const metadata: Metadata = {
  title: "Accept invitation",
  description: "Accept your Tenancy organization invitation.",
};

export default function AcceptInvitationPage() {
  return (
    <Suspense fallback={<div className="h-64" />}>
      <AcceptInvitationPanel />
    </Suspense>
  );
}
