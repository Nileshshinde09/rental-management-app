import Link from "next/link";
import { LogoutButton } from "./logout-button";

export function OnboardingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-svh">
      {/* Background texture — same language as landing/auth */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, hsl(var(--foreground) / 0.12) 1px, transparent 0)",
          backgroundSize: "24px 24px",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-40 -top-40 h-[420px] w-[420px] rounded-full bg-orange-500/10 blur-[120px]"
      />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between p-4 sm:p-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
            T
          </span>
          <span className="text-base font-semibold tracking-tight">
            Tenancy
          </span>
        </Link>
        <LogoutButton />
      </header>

      {/* Content */}
      <main className="relative z-10 flex min-h-[calc(100svh-5rem)] items-start justify-center px-4 pb-12 pt-8 sm:items-center sm:pt-0">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
