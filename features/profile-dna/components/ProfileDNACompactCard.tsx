"use client";

import Link from "next/link";
import { ArrowUpRight, Sparkles } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ProfileDNA } from "../model";

function toneToVariant(tone: ProfileDNA["readinessTone"]) {
  if (tone === "green") return "green";
  if (tone === "yellow") return "yellow";
  return "subtle";
}

export function ProfileDNACompactCard({
  dna,
  actionHref,
  actionLabel = "Open My Profile",
  className,
}: {
  dna: ProfileDNA;
  actionHref?: string;
  actionLabel?: string;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-[28px] border border-subtle-border bg-primary-card p-5 shadow-[var(--surface-shadow-sm)]",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-90"
        style={{
          background:
            "radial-gradient(circle at top right, rgba(255,97,86,0.12), transparent 34%), radial-gradient(circle at bottom left, rgba(11,101,194,0.08), transparent 30%)",
        }}
      />

      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="blue">Profile DNA</Badge>
              <Badge variant={toneToVariant(dna.readinessTone)}>
                {dna.readinessLabel}
              </Badge>
            </div>
            <h2 className="mt-4 text-2xl font-heading font-medium tracking-[-0.03em] text-primary-text">
              The operating context agents use before they act.
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-secondary-text">
              {dna.headline}
            </p>
          </div>

          {actionHref ? (
            <Button asChild size="sm" variant="outline">
              <Link href={actionHref}>
                {actionLabel}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          ) : null}
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-4">
          {dna.compactFacts.map((fact) => (
            <div
              key={fact.label}
              className="rounded-2xl border border-subtle-border bg-secondary-bg/80 px-4 py-3"
            >
              <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                {fact.label}
              </p>
              <p className="mt-2 text-base font-medium text-primary-text">{fact.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-subtle-border bg-secondary-bg/70 px-4 py-3">
          <Sparkles className="h-4 w-4 text-red" />
          <p className="text-sm text-primary-text">
            <span className="font-semibold">Priority gap:</span> {dna.primaryGap}
          </p>
        </div>
      </div>
    </section>
  );
}
