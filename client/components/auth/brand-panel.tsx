import Link from "next/link";
import { Check } from "lucide-react";

const bullets = [
  "Automated rent collection and reminders",
  "Lease renewals with digital signatures",
  "Every tenant conversation in one inbox",
];

export function BrandPanel({
  title = "Property management without the chaos.",
  subtitle = "One calm dashboard for rent, leases, maintenance, and every tenant conversation.",
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="relative hidden overflow-hidden border-r border-border/60 bg-muted/30 lg:flex lg:flex-col lg:justify-between lg:p-12">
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

      <div className="relative z-10">
        <Link href="/" className="inline-flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
            T
          </span>
          <span className="text-lg font-semibold tracking-tight">Tenancy</span>
        </Link>
      </div>

      <div className="relative z-10 max-w-md">
        <h2 className="font-mono text-4xl font-normal leading-[1.1] tracking-tight">
          {title}
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {subtitle}
        </p>

        <ul className="mt-10 space-y-3.5">
          {bullets.map((b) => (
            <li key={b} className="flex items-start gap-2.5 text-sm">
              <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-orange-500/15">
                <Check className="h-2.5 w-2.5 text-orange-600 dark:text-orange-400" />
              </span>
              <span className="text-muted-foreground">{b}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative z-10 text-xs text-muted-foreground">
        Built for landlords who care about the details.
      </div>
    </div>
  );
}
