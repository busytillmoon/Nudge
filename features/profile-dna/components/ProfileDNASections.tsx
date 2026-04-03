"use client";

import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { ProfileDNA, ProfileDNASection } from "../model";

function statusVariant(section: ProfileDNASection) {
  if (section.status === "complete") return "green";
  if (section.status === "partial") return "yellow";
  return "subtle";
}

function statusLabel(section: ProfileDNASection) {
  if (section.status === "complete") return "Ready";
  if (section.status === "partial") return "Partial";
  return "Thin";
}

export function ProfileDNASections({ dna }: { dna: ProfileDNA }) {
  return (
    <section className="rounded-[28px] border border-subtle-border bg-primary-card p-5 shadow-[var(--surface-shadow-sm)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-heading font-medium tracking-[-0.03em] text-primary-text">
            Read the full DNA
          </h2>
          <p className="mt-2 text-sm leading-6 text-secondary-text">
            Open only the sections you need. Each section shows what agents can use
            right now and what still needs filling.
          </p>
        </div>
        <Badge variant={dna.readinessTone === "green" ? "green" : dna.readinessTone === "yellow" ? "yellow" : "subtle"}>
          {dna.coveragePercent}% coverage
        </Badge>
      </div>

      <Accordion type="multiple" className="mt-6 space-y-3">
        {dna.sections.map((section) => (
          <AccordionItem
            key={section.id}
            value={section.id}
            className="overflow-hidden rounded-2xl border border-subtle-border bg-secondary-bg/80 px-4"
          >
            <AccordionTrigger className="hover:no-underline">
              <div className="flex min-w-0 flex-1 flex-col items-start gap-2 py-1 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-medium text-primary-text">
                    {section.title}
                  </span>
                  <Badge variant={statusVariant(section)}>{statusLabel(section)}</Badge>
                </div>
                <p className="text-sm text-secondary-text">{section.summary}</p>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {section.items.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-subtle-border bg-primary-card px-4 py-3"
                  >
                    <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                      {item.label}
                    </p>
                    <p
                      className={`mt-2 text-sm leading-6 ${
                        item.missing ? "text-tertiary-text" : "text-primary-text"
                      }`}
                    >
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
