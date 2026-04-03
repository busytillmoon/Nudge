import type { Metadata } from "next";
import Link from "next/link";
import { APP_URL } from "@/lib/constants";
import { ArrowRight, Zap } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Outreach | Dopamyn",
  description: "Outreach workspace in Dopamyn Studio.",
  alternates: { canonical: `${APP_URL}/studio/outreach` },
};

const OUTREACH_STATS = [
  { value: "1,240+", label: "Active participants" },
  { value: "42%", label: "Avg reply rate" },
  { value: "$0.10", label: "Cost per DM" },
] as const;

export default function StudioOutreachPage() {
  return (
    <section
      aria-label="Outreach workspace"
      className="relative isolate min-h-full overflow-hidden"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 flex justify-center">
        <div className="h-64 w-64 rounded-full bg-blue-bg blur-3xl sm:h-80 sm:w-80" />
      </div>
      <div className="pointer-events-none absolute bottom-8 right-0 -z-10 h-48 w-48 rounded-full bg-secondary-bg blur-3xl sm:h-64 sm:w-64" />

      <div className="mx-auto flex min-h-[calc(100vh-220px)] w-full max-w-5xl flex-col items-center justify-center px-4 py-10 text-center sm:px-6 sm:py-16">
        <Badge
          variant="blue"
          className="gap-1.5 border-transparent bg-blue-bg px-3 py-1 text-[13px] font-medium text-blue"
        >
          <Zap className="h-3.5 w-3.5" />
          <span>Peer-to-peer DM campaigns</span>
        </Badge>

        <div className="mt-8 max-w-4xl">
          <h1
            aria-label="Reach your ICP through DMs at scale"
            className="text-balance font-heading text-4xl font-semibold tracking-[-0.04em] text-primary-text sm:text-5xl lg:text-6xl"
          >
            Reach your ICP through{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  "linear-gradient(135deg, var(--blue) 0%, color-mix(in srgb, var(--blue) 72%, white 28%) 100%)",
              }}
            >
              DMs
            </span>
            <span className="block">at scale</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-8 text-secondary-text sm:text-xl sm:leading-9">
            Launch targeted campaigns, define your audience, and let real people deliver your
            message. Pay only for results.
          </p>
        </div>

        <div className="mt-10 flex w-full max-w-xl flex-col items-center justify-center gap-3 sm:flex-row">
          <Button
            asChild
            size="lg"
            className="w-full rounded-2xl border border-transparent bg-[var(--primary-text)] px-7 text-[15px] text-[var(--primary-bg)] shadow-none hover:bg-[var(--primary-text)]/95 sm:w-auto"
          >
            <Link href="/studio/outreach/create">
              Launch Campaign
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full rounded-2xl border-subtle-border bg-primary-card px-7 text-[15px] shadow-none sm:w-auto"
          >
            Join as Participant
          </Button>
        </div>

        <div className="mt-14 grid w-full max-w-3xl gap-4 sm:grid-cols-3">
          {OUTREACH_STATS.map((stat) => (
            <article
              key={stat.label}
              className="rounded-[24px] border border-subtle-border bg-primary-card px-6 py-7 shadow-[var(--surface-shadow-sm)]"
            >
              <p className="font-heading text-3xl font-semibold tracking-[-0.03em] text-primary-text">
                {stat.value}
              </p>
              <p className="mt-3 text-sm text-secondary-text">{stat.label}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
