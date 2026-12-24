import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AnimatedGridPattern } from "@/components/ui/animated-grid-pattern";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CtaSection() {
  return (
    <section className="relative overflow-hidden border-t border-border/40 py-24 sm:py-32">
      {/* Reused AnimatedGridPattern with a different mask */}
      <AnimatedGridPattern
        numSquares={30}
        maxOpacity={0.3}
        duration={4}
        repeatDelay={0.5}
        className={cn(
          "absolute inset-0 h-full w-full opacity-60",
          "[mask-image:radial-gradient(500px_circle_at_center,white,transparent)]",
        )}
      />

      <div className="relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6">
        <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
          Your properties deserve a better system.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
          Join landlords who stopped juggling spreadsheets and started running
          tenancies from one calm place.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Button size="lg" className="h-12 px-8" asChild>
            <Link href="/register" className="flex justify-center items-center">
              Start free
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button variant="ghost" size="lg" className="h-12 px-6" asChild>
            <Link href="#pricing">View pricing</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
