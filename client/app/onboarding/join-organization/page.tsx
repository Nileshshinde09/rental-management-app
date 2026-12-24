import type { Metadata } from "next";
import { JoinOrganizationPanel } from "@/components/onboarding/join-organization-panel";

export const metadata: Metadata = {
  title: "Join organization",
};

export default function JoinOrganizationPage() {
  return <JoinOrganizationPanel />;
}
