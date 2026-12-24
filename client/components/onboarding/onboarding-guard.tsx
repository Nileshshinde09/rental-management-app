"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { me } from "@/lib/api/auth";

export function OnboardingGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const hydrated = useAuthStore((s) => s.hydrated);
  const token = useAuthStore((s) => s.token);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!hydrated) return;

    if (!token) {
      router.replace("/login?next=%2Fonboarding");
      return;
    }

    me()
      .then((data) => {
        if (data.organizations.length > 0) {
          router.replace("/dashboard");
          return;
        }
        setChecking(false);
      })
      .catch(() => router.replace("/login"));
  }, [hydrated, token, router]);

  if (!hydrated || checking) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return <>{children}</>;
}
