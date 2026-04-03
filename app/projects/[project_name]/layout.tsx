import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

function formatProjectTitle(projectName: string): string {
  const normalized = decodeURIComponent(projectName).trim();
  if (!normalized) return "Project";

  return normalized
    .replace(/^@/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ project_name: string }>;
}): Promise<Metadata> {
  const { project_name } = await params;
  const domain = APP_URL;
  const title = `Project | ${formatProjectTitle(project_name)}`;
  const description =
    "Explore the live project page with campaign, mindshare, and analytics context on Dopamyn.";
  const ogImageUrl = `${domain}/api/og`;
  const pageUrl = `${domain}/projects/${project_name}`;

  return {
    title,
    description,
    openGraph: {
      type: "website",
      title,
      description,
      url: pageUrl,
      siteName: "Dopamyn",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      creator: "@dopamyn_fun",
      site: "@dopamyn_fun",
      images: [ogImageUrl],
    },
    alternates: {
      canonical: pageUrl,
    },
  };
}

export default function ProjectLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
