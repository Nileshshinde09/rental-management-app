"use client";

import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { AnimatedGridPattern } from "@/components/ui/animated-grid-pattern";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { AnimatedGradientText } from "@/components/ui/animated-gradient-text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Hero() {
  return (
    <section className="relative flex min-h-[92vh] items-center justify-center overflow-hidden pt-16">
      {/* Background — the single anchor */}
      <AnimatedGridPattern
        numSquares={40}
        maxOpacity={0.4}
        duration={4}
        repeatDelay={0.5}
        className={cn(
          "absolute inset-0 h-full w-full",
          "[mask-image:radial-gradient(600px_circle_at_center,white,transparent)]",
        )}
      />

      {/* Soft warm glow — not a rainbow */}
      <div className="pointer-events-none absolute left-1/2 top-1/3 h-[400px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-500/10 blur-[120px]" />

      <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6">
        <Badge
          variant="outline"
          className="mb-6 gap-1.5 border-orange-500/30 bg-orange-500/5 text-orange-600 dark:text-orange-400"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Built for independent landlords
        </Badge>

        <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
          Stop chasing rent.{" "}
          <AnimatedGradientText className="from-orange-500 via-amber-500 to-orange-600">
            Start managing tenancies.
          </AnimatedGradientText>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg">
          Tenancy brings your leases, rent collection, maintenance requests, and
          tenant communication into one calm dashboard — so you can run your
          properties without running your life.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <ShimmerButton
            asChild
            className="h-12 px-8 text-base font-medium"
            background="hsl(var(--primary))"
          >
            <Link
              href="/register"
              className="flex space-x-1 justify-center items-center"
            >
              Start free — no card required
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </ShimmerButton>

          <Button variant="ghost" size="lg" className="h-12 px-6" asChild>
            <Link href="#how-it-works">See how it works</Link>
          </Button>
        </div>

        {/* Micro trust line */}
        <p className="mt-6 text-xs text-muted-foreground">
          Free for up to 2 units · Cancel anytime · Your data stays yours
        </p>
      </div>
    </section>
  );
}
