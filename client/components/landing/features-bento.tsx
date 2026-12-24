"use client";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  CreditCard,
  FileText,
  MessageSquare,
  Wrench,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";

import { BentoGrid, BentoCard } from "@/components/ui/bento-grid";
import { BorderBeam } from "@/components/ui/border-beam";
import { NumberTicker } from "@/components/ui/number-ticker";
import { cn } from "@/lib/utils";

type Feature = {
  Icon: LucideIcon;
  name: string;
  description: string;
  className: string;
  featured?: boolean;
  background: ReactNode;
};

const features: Feature[] = [
  {
    Icon: CreditCard,
    name: "Rent collection that runs itself",
    description:
      "Automated reminders, one-click payments, and instant reconciliation.",
    className: "lg:col-span-2",
    featured: true,
    background: (
      <div className="pointer-events-none absolute inset-x-0 top-10 px-5 pb-5 sm:px-6 sm:pb-6">
        <div className="relative ml-auto w-full max-w-[260px]">
          {/* Decorative glow */}
          <div className="absolute -inset-4 rounded-3xl bg-orange-500/10 blur-2xl" />

          {/* Dashboard preview - not a button */}
          <div className="relative rounded-xl border border-border/70 bg-background/95 p-3 shadow-xl shadow-black/5 backdrop-blur-md">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10">
                  <CreditCard className="size-4 text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs font-semibold">March rent</p>
                  <p className="text-[10px] text-muted-foreground">
                    Monthly collection
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-medium text-emerald-600">
                <CheckCircle2 className="size-3" />
                On track
              </div>
            </div>

            <div className="mt-4 flex items-end justify-between">
              <div>
                <p className="text-[10px] text-muted-foreground">
                  Collection progress
                </p>
                <p className="mt-0.5 text-2xl font-semibold tracking-tight">
                  <NumberTicker value={92} />%
                </p>
              </div>
              <p className="text-[10px] font-medium text-emerald-600">
                +12% this month
              </p>
            </div>

            <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full w-[92%] rounded-full bg-gradient-to-r from-orange-500 to-amber-400" />
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-3 text-[10px]">
              <span className="text-muted-foreground">Rent collected</span>
              <span className="font-semibold">92 of 100 units</span>
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    Icon: FileText,
    name: "Leases, signed and stored",
    description:
      "Digital signatures, renewal reminders, and a searchable document vault.",
    className: "lg:col-span-1",
    background: null,
  },
  {
    Icon: Wrench,
    name: "Maintenance without the phone tag",
    description:
      "Tenants submit requests with photos. You assign, track, and close — all in one thread.",
    className: "lg:col-span-1",
    background: null,
  },
  {
    Icon: MessageSquare,
    name: "One inbox for every tenant",
    description:
      "SMS, email, and in-app messages land in a single timeline. Nothing gets lost.",
    className: "lg:col-span-2",
    background: (
      <div className="pointer-events-none absolute inset-x-0 top-10 px-5 pb-5 sm:px-6 sm:pb-6">
        <div className="relative ml-auto max-w-[290px] space-y-2">
          {/* Decorative glow */}
          <div className="absolute -inset-4 rounded-3xl bg-orange-500/10 blur-2xl" />

          {/* Static message previews - not buttons */}
          <div className="relative flex items-center gap-3 rounded-xl border border-border/60 bg-background/95 p-3 shadow-lg shadow-black/5 backdrop-blur-md">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10">
              <Wrench className="size-4 text-orange-600" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold">
                  Maintenance request
                </p>
                <span className="shrink-0 text-[9px] text-muted-foreground">
                  10:42 AM
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                Leak in bathroom
              </p>
            </div>
            <span className="size-2 shrink-0 rounded-full bg-orange-500" />
          </div>

          <div className="relative ml-5 flex items-center gap-3 rounded-xl border border-border/60 bg-background/95 p-3 shadow-lg shadow-black/5 backdrop-blur-md">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/10">
              <MessageSquare className="size-4 text-blue-600" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold">Tenant message</p>
                <span className="shrink-0 text-[9px] text-muted-foreground">
                  11:15 AM
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                When is rent due?
              </p>
            </div>
          </div>

          <div className="relative ml-10 flex items-center gap-3 rounded-xl border border-border/60 bg-background/95 p-3 shadow-lg shadow-black/5 backdrop-blur-md">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10">
              <FileText className="size-4 text-emerald-600" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-semibold">
                  Lease conversation
                </p>
                <span className="shrink-0 text-[9px] text-muted-foreground">
                  12:08 PM
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                Renewal options
              </p>
            </div>
          </div>
        </div>
      </div>
    ),
  },
];

export function FeaturesBento() {
  return (
    <section id="features" className="relative py-20 sm:py-28 lg:py-32">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-orange-600 dark:text-orange-400">
            Everything in one place
          </p>

          <h2 className="mt-3 text-balance font-mono text-3xl font-normal tracking-tight sm:text-4xl lg:text-5xl">
            The tools you need. The clutter you don&apos;t.
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-pretty leading-relaxed text-muted-foreground">
            Built around the six things landlords actually do every week — not a
            feature list written for a demo.
          </p>
        </div>

        <BentoGrid className="mt-12 grid auto-rows-[22rem] grid-cols-3 gap-4 sm:mt-16 sm:gap-5">
          {features.map((feature) => (
            <div
              key={feature.name}
              className={cn(
                "relative isolate h-full min-h-0 overflow-hidden rounded-2xl",
                feature.className,
                feature.featured && "border border-orange-500/30",
              )}
            >
              <BentoCard
                name={feature.name}
                description={feature.description}
                Icon={feature.Icon}
                className="h-full"
                background={feature.background}
              />

              {feature.featured && (
                <BorderBeam
                  size={200}
                  duration={10}
                  colorFrom="#f97316"
                  colorTo="#f59e0b"
                />
              )}
            </div>
          ))}
        </BentoGrid>
      </div>
    </section>
  );
}
