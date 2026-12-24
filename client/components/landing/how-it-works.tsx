"use client";

import { AnimatedGradientText } from "@/components/ui/animated-gradient-text";
import { cn } from "@/lib/utils";

const steps = [
  {
    number: "01",
    title: "Add your properties",
    body: "Import units from a spreadsheet or add them one by one. Takes about four minutes.",
  },
  {
    number: "02",
    title: "Invite your tenants",
    body: "They get a link. They set up payment. You stop sending reminder texts.",
  },
  {
    number: "03",
    title: "Run everything from one dashboard",
    body: "Rent, requests, leases, and messages — all in a single calm view.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="relative border-t border-border/40 py-24 sm:py-32"
    >
      {/* Soft radial glow — replaces the lamp effect */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-500/10 blur-[120px]"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium uppercase tracking-widest text-orange-600 dark:text-orange-400">
            How it works
          </p>
          <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            From spreadsheet to system in an{" "}
            <AnimatedGradientText className="from-orange-500 via-amber-500 to-orange-600">
              afternoon
            </AnimatedGradientText>
          </h2>
          <p className="mt-4 text-pretty text-muted-foreground">
            Three steps. No onboarding calls. No migration project.
          </p>
        </div>

        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {steps.map((step) => (
            <div
              key={step.number}
              className="group relative rounded-2xl border border-border/60 bg-card p-6 transition-colors hover:border-orange-500/40"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500/10 font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                {step.number}
              </span>
              <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}