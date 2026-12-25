import type { Metadata } from "next";
import { CreateOrganizationForm } from "@/components/onboarding/create-organization-form";

export const metadata: Metadata = {
  title: "New Workspace",
};

export default function NewOrganizationPage() {
  return (
    <div className="mx-auto max-w-md py-8">
      <CreateOrganizationForm />
    </div>
  );
}