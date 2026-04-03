import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

const EXTERNAL_API_BASE = process.env.NEXT_PUBLIC_CREDBUZZ_API_URL;

async function fetchCommunity(communityName: string) {
  try {
    if (!EXTERNAL_API_BASE) {
      return null;
    }

    // Fetch community data using project_id filter
    const url = `${EXTERNAL_API_BASE}/projects?project_id=${encodeURIComponent(communityName)}&per_page=1`;
    
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      // Cache for 60 seconds to reduce API calls
      next: { revalidate: 60 },
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const projects = data.projects || data.data || [];
    
    if (projects.length === 0) {
      return null;
    }

    const project = projects[0];
    
    // Transform to community format
    return {
      project_name: project.project_name,
      project_handle: project.project_handle,
      project_symbol: project.project_symbol,
      name: project.project_name || project.project_handle || "Untitled Project",
      description: project.project_twitter_profile?.bio || "",
      followers: project.project_twitter_profile?.followers_count || 0,
      active_quests: project.active_quest_count || 0,
      image: project.project_twitter_profile?.profile_image_url || null,
      verified: project.project_twitter_profile?.is_verified || false,
    };
  } catch (error) {
    console.error("Error fetching community for metadata:", error);
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ community_name: string }>;
}): Promise<Metadata> {
  const { community_name } = await params;
  const domain = APP_URL ;
  
  const community = await fetchCommunity(community_name);

  if (!community) {
    return {
      title: "Community Not Found",
      description: "The community you're looking for doesn't exist or has been removed.",
    };
  }

  const title = community.name || community.project_name || community.project_handle || "Community";
  const handle = community.project_handle || community_name;
  const description = community.description || 
    `${title}${community.project_symbol ? ` (${community.project_symbol})` : ""} on Dopamyn. ${community.active_quests > 0 ? `${community.active_quests} active campaigns. ` : ""}${community.followers > 0 ? `${community.followers.toLocaleString()} followers. ` : ""}Join this Web3 community and participate in campaigns.`;

  // Create OG image URL - use community image if available, otherwise default
  const ogImageUrl = community.image 
    ? community.image 
    : `${domain}/api/og`;

  // Create page URL
  const pageUrl = `${domain}/communities/${community_name}`;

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
      creator: handle ? `@${handle}` : "@dopamyn_fun",
      site: "@dopamyn_fun",
      images: [ogImageUrl],
    },
    alternates: {
      canonical: pageUrl,
    },
  };
}

export default function CommunityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

