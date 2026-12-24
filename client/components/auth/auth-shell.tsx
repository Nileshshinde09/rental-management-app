import Link from "next/link";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { BrandPanel } from "./brand-panel";

export function AuthShell({
  children,
  brandTitle,
  brandSubtitle,
}: {
  children: React.ReactNode;
  brandTitle?: string;
  brandSubtitle?: string;
}) {
  return (
    <div className="relative min-h-svh lg:grid lg:grid-cols-[1.1fr_1fr]">
      <BrandPanel title={brandTitle} subtitle={brandSubtitle} />

      <div className="relative flex min-h-svh flex-col">
        <div className="flex items-center justify-between p-4 sm:p-6 lg:justify-end">
          <Link href="/" className="flex items-center gap-2 lg:hidden">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
              T
            </span>
            <span className="text-base font-semibold tracking-tight">Tenancy</span>
          </Link>
          <ThemeToggle />
        </div>

        <div className="flex flex-1 items-center justify-center px-4 pb-12 sm:px-6">
          <div className="w-full max-w-sm">{children}</div>
        </div>

        <p className="p-4 text-center text-xs text-muted-foreground lg:hidden">
          © 2025 Tenancy
        </p>
      </div>
    </div>
  );
}