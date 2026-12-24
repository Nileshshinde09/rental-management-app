"use client";

import { Marquee } from "@/components/ui/marquee";

const logos = [
  "Zillow",
  "Apartments.com",
  "Buildium",
  "AppFolio",
  "RentRedi",
  "TurboTenant",
  "Avail",
  "Hemlane",
];

export function SocialProof() {
  return (
    <section className="border-y border-border/40 bg-muted/30 py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="mb-6 text-center text-xs font-medium uppercase tracking-widest text-muted-foreground">
          Trusted by landlords who manage 2–200 units
        </p>

        <Marquee pauseOnHover className="[--duration:35s]">
          {logos.map((logo) => (
            <div
              key={logo}
              className="mx-8 flex items-center text-lg font-semibold tracking-tight text-muted-foreground/70 transition-colors hover:text-foreground"
            >
              {logo}
            </div>
          ))}
        </Marquee>
      </div>
    </section>
  );
}