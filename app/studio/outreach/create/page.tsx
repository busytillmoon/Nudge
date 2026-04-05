import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
import { OutreachCreateClient } from "./OutreachCreateClient";

export const metadata: Metadata = {
  title: "Create Outreach Campaign | Nudge",
  description: "Create an outreach campaign in Nudge Studio.",
  alternates: { canonical: `${APP_URL}/studio/outreach/create` },
};

export default function StudioOutreachCreatePage() {
  return <OutreachCreateClient />;
}
