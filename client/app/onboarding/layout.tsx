import { OnboardingGuard } from "@/components/onboarding/onboarding-guard";
import { OnboardingShell } from "@/components/onboarding/onboarding-shell";

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <OnboardingGuard>
      <OnboardingShell>{children}</OnboardingShell>
    </OnboardingGuard>
  );
}