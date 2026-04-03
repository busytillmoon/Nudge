import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
import AgentsClient from "./AgentsClient";

export const metadata: Metadata = {
  title: "Agents | Dopamyn",
  description:
    "Put Dopamyn agents to work. Start a chat, frame the job, and execute from your Profile DNA.",
  alternates: {
    canonical: `${APP_URL}/agents`,
  },
  openGraph: {
    url: `${APP_URL}/agents`,
  },
};

export default function AgentsPage() {
  return <AgentsClient />;
}
