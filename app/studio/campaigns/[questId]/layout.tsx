import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  "https://api.dopamyn.fun";

async function fetchQuestDetails(questId: string) {
  try {
    const url = `${EXTERNAL_API_BASE}/quests/${questId}/details`;
    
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
    return data.data || data;
  } catch (error) {
    console.error("Error fetching quest details for metadata:", error);
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ questId: string }>;
}): Promise<Metadata> {
  const { questId } = await params;
  const domain = APP_URL ;
  
  const quest = await fetchQuestDetails(questId);

  if (!quest) {
    return {
      title: "Campaign Not Found",
      description: "The campaign you're looking for doesn't exist or has been removed.",
    };
  }

  const title = quest.title + " | Dopamyn Campaign";
  const creatorHandle = quest.creator_x_handle || "";
  const rewardPool = quest.reward_pool || 0;
  const totalParticipants = quest.total_participants || 0;
  const chain = quest.chain || "base";
  const tokenSymbol = quest.token_address ? "USDC" : "USDC"; // You might want to fetch actual token symbol
  
  // Create a rich description
  const description = quest.description || 
    `${title} by @${creatorHandle}. Join this Web3 campaign on ${chain.toUpperCase()} and earn rewards. ${totalParticipants > 0 ? `${totalParticipants} participants. ` : ""}Reward pool: ${rewardPool} ${tokenSymbol}.`;

  // Create OG image URL - use default OG image for now
  // TODO: Create a dynamic OG image endpoint for quests at /api/og/quest/[questId]
  const ogImageUrl = `${domain}/api/og`;

  // Create page URL
  const pageUrl = `${domain}/studio/campaigns/${questId}`;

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
      creator: creatorHandle ? `@${creatorHandle}` : "@dopamyn_fun",
      site: "@dopamyn_fun",
      images: [ogImageUrl],
    },
    alternates: {
      canonical: pageUrl,
    },
  };
}

export default function CampaignDetailsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

