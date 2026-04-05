"use client";

import Image from "next/image";

const STEP_IMAGE_MAP: Record<string, { src: string; alt: string }> = {
  "individual-role": { src: "/demoUser.png", alt: "Role selection preview" },
  "individual-affiliation": { src: "/targetedIcon.png", alt: "Project affiliation preview" },
  "individual-trading": { src: "/baseBatch.png", alt: "Wallet connection preview" },
  "individual-goals": { src: "/earn.png", alt: "Goal setup preview" },
  "brand-type": { src: "/bb.png", alt: "Brand type preview" },
  "brand-stage": { src: "/baseBatch.png", alt: "Brand stage preview" },
  "brand-token": { src: "/icons/nudge/nudge-mark.svg", alt: "Token setup preview" },
  "brand-goals": { src: "/landingPageBg.png", alt: "Brand goals preview" },
  entry: { src: "/onboardingBg.png", alt: "Onboarding preview" },
};

interface StepIllustrationProps {
  stepId?: string;
}

export function StepIllustration({ stepId }: StepIllustrationProps) {
  const asset = (stepId && STEP_IMAGE_MAP[stepId]) || STEP_IMAGE_MAP.entry;

  return (
    <div className="mb-4 overflow-hidden rounded-xl border border-subtle-border bg-secondary-bg">
      <div className="relative h-24 w-full">
        <Image src={asset.src} alt={asset.alt} fill className="object-cover" />
      </div>
    </div>
  );
}
