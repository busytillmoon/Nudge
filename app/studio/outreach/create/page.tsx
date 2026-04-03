import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
import { OutreachCreateClient } from "./OutreachCreateClient";

export const metadata: Metadata = {
  title: "Create Outreach Campaign | Dopamyn",
  description: "Create an outreach campaign in Dopamyn Studio.",
  alternates: { canonical: `${APP_URL}/studio/outreach/create` },
};

export default function StudioOutreachCreatePage() {
  return <OutreachCreateClient />;
}
