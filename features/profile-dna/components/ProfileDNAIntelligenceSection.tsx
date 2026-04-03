"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import type {
  ProfileDNAIntelligence,
  ProfileDNAIntelligenceKpi,
} from "../intelligence";

const ARTICLE_SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "business-model", label: "Business model and distribution" },
  { id: "product-technology", label: "Product and technology" },
  { id: "traction", label: "Traction and signals" },
  { id: "partnerships", label: "Partnerships and ecosystem" },
  { id: "momentum", label: "Recent developments" },
  { id: "strategy", label: "Strengths, opportunities, and roadmap" },
] as const;

function ArticleSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-subtle-border pt-6 first:border-t-0 first:pt-0">
      <h3 className="text-lg font-heading font-medium tracking-[-0.03em] text-primary-text sm:text-xl">
        {title}
      </h3>
      <div className="mt-4 space-y-4 text-sm leading-7 text-secondary-text sm:text-[15px]">
        {children}
      </div>
    </section>
  );
}

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 px-4 py-3">
      <dt className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
        {label}
      </dt>
      <dd className="text-sm leading-6 text-primary-text">{value}</dd>
    </div>
  );
}

function MetricRow({ metric }: { metric: ProfileDNAIntelligenceKpi }) {
  return (
    <div className="border-t border-subtle-border px-4 py-3 first:border-t-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
            {metric.label}
          </p>
          <p className="mt-1 text-sm leading-6 text-secondary-text">{metric.helper}</p>
        </div>
        <p className="text-lg font-heading font-medium tracking-[-0.03em] text-primary-text">
          {metric.value}
        </p>
      </div>
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3">
          <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-red" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function ProfileDNAIntelligenceSection({
  intelligence,
}: {
  intelligence: ProfileDNAIntelligence;
}) {
  return (
    <section className="overflow-hidden rounded-[28px] border border-subtle-border bg-primary-card shadow-[var(--surface-shadow-sm)]">
      <div className="border-b border-subtle-border px-5 py-5 sm:px-6 sm:py-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="blue">Profile intelligence</Badge>
          <Badge variant="subtle">Wikipedia-style profile context</Badge>
        </div>

        <h2 className="mt-4 text-3xl font-heading font-medium tracking-[-0.04em] text-primary-text sm:text-4xl">
          {intelligence.name}
        </h2>
        <p className="mt-3 max-w-4xl text-base leading-7 text-primary-text">
          {intelligence.oneLineDescription}
        </p>
        <p className="mt-3 max-w-4xl text-sm leading-7 text-secondary-text">
          {intelligence.methodology}
        </p>
      </div>

      <div className="grid gap-6 px-5 py-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-6 lg:py-6">
        <div className="min-w-0 space-y-6">
          <nav
            aria-label="Contents"
            className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4"
          >
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
              Contents
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {ARTICLE_SECTIONS.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="rounded-xl border border-subtle-border bg-primary-card px-3 py-2 text-sm text-primary-text transition-colors hover:border-red/30 hover:text-red"
                >
                  {section.label}
                </a>
              ))}
            </div>
          </nav>

          <ArticleSection id="overview" title="Overview">
            {intelligence.overview.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <p>{intelligence.marketPosition}</p>
            <div className="flex flex-wrap gap-2 pt-2">
              {intelligence.badges.map((badge) => (
                <Badge key={badge} variant="subtle">
                  {badge}
                </Badge>
              ))}
            </div>
          </ArticleSection>

          <ArticleSection
            id="business-model"
            title="Business model and distribution"
          >
            {intelligence.summaryCards.map((card) => (
              <div key={card.title}>
                <p className="text-sm font-medium uppercase tracking-[0.08em] text-tertiary-text">
                  {card.title}
                </p>
                <p className="mt-2">{card.body}</p>
              </div>
            ))}
          </ArticleSection>

          <ArticleSection id="product-technology" title="Product and technology">
            <BulletList items={intelligence.productCapabilities} />
          </ArticleSection>

          <ArticleSection id="traction" title="Traction and signals">
            <p>
              The current profile points to unusually fast early adoption for an
              execution-focused product. The clearest traction signal is the
              combination of user growth, campaign volume, and real reward
              distribution across a wide geographic footprint.
            </p>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {intelligence.kpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-subtle-border bg-secondary-bg/70 px-4 py-4"
                >
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                    {kpi.label}
                  </p>
                  <p className="mt-2 text-2xl font-heading font-medium tracking-[-0.03em] text-primary-text">
                    {kpi.value}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-secondary-text">
                    {kpi.helper}
                  </p>
                </div>
              ))}
            </div>
          </ArticleSection>

          <ArticleSection
            id="partnerships"
            title="Partnerships and ecosystem"
          >
            <BulletList items={intelligence.partnershipSignals} />
          </ArticleSection>

          <ArticleSection id="momentum" title="Recent developments">
            <div className="space-y-4">
              {intelligence.recentMomentum.map((item) => (
                <div
                  key={`${item.date}-${item.title}`}
                  className="rounded-2xl border border-subtle-border bg-secondary-bg/70 px-4 py-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="subtle">{item.date}</Badge>
                    <p className="text-sm font-medium text-primary-text">
                      {item.title}
                    </p>
                  </div>
                  <p className="mt-3 text-sm leading-7 text-secondary-text">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </ArticleSection>

          <ArticleSection
            id="strategy"
            title="Strengths, opportunities, and roadmap"
          >
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="rounded-2xl border border-subtle-border bg-secondary-bg/70 px-4 py-4">
                <p className="text-sm font-medium text-primary-text">Strengths</p>
                <div className="mt-4">
                  <BulletList items={intelligence.strengths} />
                </div>
              </div>
              <div className="rounded-2xl border border-subtle-border bg-secondary-bg/70 px-4 py-4">
                <p className="text-sm font-medium text-primary-text">Opportunities</p>
                <div className="mt-4">
                  <BulletList items={intelligence.opportunities} />
                </div>
              </div>
              <div className="rounded-2xl border border-subtle-border bg-secondary-bg/70 px-4 py-4">
                <p className="text-sm font-medium text-primary-text">Roadmap</p>
                <div className="mt-4">
                  <BulletList items={intelligence.roadmap} />
                </div>
              </div>
            </div>
          </ArticleSection>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-2xl border border-subtle-border bg-secondary-bg/70">
            <div className="border-b border-subtle-border px-4 py-4">
              <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                Profile card
              </p>
              <p className="mt-2 text-lg font-heading font-medium tracking-[-0.03em] text-primary-text">
                {intelligence.name}
              </p>
              <p className="mt-2 text-sm leading-6 text-secondary-text">
                {intelligence.marketPosition}
              </p>
            </div>
            <dl className="divide-y divide-subtle-border">
              {intelligence.facts.map((fact) => (
                <FactRow key={fact.label} label={fact.label} value={fact.value} />
              ))}
            </dl>
          </div>

          <div className="overflow-hidden rounded-2xl border border-subtle-border bg-secondary-bg/70">
            <div className="border-b border-subtle-border px-4 py-4">
              <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                Narratives
              </p>
            </div>
            <div className="flex flex-wrap gap-2 px-4 py-4">
              {intelligence.narratives.map((narrative) => (
                <span
                  key={narrative}
                  className="rounded-full border border-subtle-border bg-primary-card px-3 py-1.5 text-xs font-medium uppercase tracking-[0.08em] text-secondary-text"
                >
                  {narrative}
                </span>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-subtle-border bg-secondary-bg/70">
            <div className="border-b border-subtle-border px-4 py-4">
              <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                Key metrics
              </p>
            </div>
            <div>
              {intelligence.kpis.map((kpi) => (
                <MetricRow key={kpi.label} metric={kpi} />
              ))}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
