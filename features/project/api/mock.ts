import { ProjectDummyData, MindshareData, TopAccount, TopTweet, AmbassadorsData, AILogEntry, ActivityFeedEntry, AnalyticsData } from "../types";
import { Quest } from "@/lib/types";
import { ChartDataPoint } from "@/app/types";

// Sample X accounts provided
const SAMPLE_ACCOUNTS = [
  { handle: "_cryptokush_", image: "https://pbs.twimg.com/profile_images/1700889489030168576/qupWBB_w_400x400.jpg", name: "Crypto Kush" },
  { handle: "_getexpensive", image: "https://pbs.twimg.com/profile_images/2008842029296414720/yMod6p8t_400x400.jpg", name: "Get Expensive" },
  { handle: "0x_Imperius", image: "https://pbs.twimg.com/profile_images/1638073671909531652/zc8Dw4zT_400x400.jpg", name: "0x Imperius" },
  { handle: "0xFitz", image: "https://pbs.twimg.com/profile_images/1966258589095383040/NzcYh7FB_400x400.jpg", name: "0x Fitz" },
  { handle: "altcoincadet", image: "https://pbs.twimg.com/profile_images/1582887603111600128/HjcCOpY1_400x400.jpg", name: "Altcoin Cadet" },
  { handle: "0xholiday", image: "https://pbs.twimg.com/profile_images/1764861050959122432/fgMbsnq__400x400.jpg", name: "0x Holiday" },
  { handle: "0xngmi", image: "https://pbs.twimg.com/profile_images/1653148127623249924/E5-smZYA_400x400.jpg", name: "0x NGMI" },
  { handle: "0xthade", image: "https://pbs.twimg.com/profile_images/1972343274624126976/iXk0S34q_400x400.jpg", name: "0x Thade" },
  { handle: "0xUnihax0r", image: "https://pbs.twimg.com/profile_images/1975435335980228609/zoAbqm6K_400x400.jpg", name: "0x Unihax0r" },
  { handle: "1goonrich", image: "https://pbs.twimg.com/profile_images/1854855939993526272/yo1T9Bbh_400x400.jpg", name: "1 Goon Rich" },
  { handle: "500altcoins", image: "https://pbs.twimg.com/profile_images/1985041606349672448/aD4GahYG_400x400.jpg", name: "500 Altcoins" },
  { handle: "AdamEShelton", image: "https://pbs.twimg.com/profile_images/1581500481846886401/prV9SyWd_400x400.jpg", name: "Adam E Shelton" },
  { handle: "AdamHODL", image: "https://pbs.twimg.com/profile_images/1785428597227859968/pClbufCx_400x400.jpg", name: "Adam HODL" },
  { handle: "AddictDefi", image: "https://pbs.twimg.com/profile_images/1631045274893205505/C4Ky9xsx_400x400.jpg", name: "Addict DeFi" },
  { handle: "Addicted_Ape", image: "https://pbs.twimg.com/profile_images/1872813279677915136/ma6A71Fu_400x400.jpg", name: "Addicted Ape" },
  { handle: "Adel_Crypto", image: "https://pbs.twimg.com/profile_images/1946868998802710528/oY8RBRwn_400x400.jpg", name: "Adel Crypto" },
  { handle: "AJ_cryptoo", image: "https://pbs.twimg.com/profile_images/1952247114915844096/A6CTEIiu_400x400.jpg", name: "AJ Crypto" },
  { handle: "AlchemistETH", image: "https://pbs.twimg.com/profile_images/1859198931671879680/9Xpyqk_T_200x200.jpg", name: "Alchemist ETH" },
  { handle: "alee", image: "https://pbs.twimg.com/profile_images/1602486890849894400/9gctws97_400x400.jpg", name: "Alee" },
  { handle: "alex_crypto_man", image: "https://pbs.twimg.com/profile_images/1775252428717424640/p_EAR9mJ_400x400.jpg", name: "Alex Crypto Man" },
  { handle: "AlgodTrading", image: "https://pbs.twimg.com/profile_images/1636690509392490497/tT4ijNv3_400x400.jpg", name: "Algod Trading" },
  { handle: "alpha_pls", image: "https://pbs.twimg.com/profile_images/1504139683751763971/YDAbI0Ay_400x400.jpg", name: "Alpha PLS" },
  { handle: "AlphaCryptOmega", image: "https://pbs.twimg.com/profile_images/1743348898695901184/1hKxVCgt_400x400.png", name: "Alpha Crypt Omega" },
];

// Generate random number in range
const random = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

// Generate mindshare data
function generateMindshareData(period: "1d" | "7d" | "30d"): MindshareData["data"] {
  const multiplier = period === "1d" ? 1 : period === "7d" ? 7 : 30;
  return SAMPLE_ACCOUNTS.slice(0, 15).map((account, index) => {
    const buzz = random(1000 * multiplier, 50000 * multiplier);
    const totalBuzz = 500000 * multiplier;
    return {
      author_handle: account.handle,
      author_buzz: buzz,
      project_buzz: totalBuzz,
      mindshare_percent: (buzz / totalBuzz) * 100,
      tweet_count: random(5 * multiplier, 50 * multiplier),
      rank: index + 1,
      user_info: {
        name: account.name,
        handle: account.handle,
        profile_image_url: account.image,
        followers_count: random(5000, 500000),
        engagement_score: random(50, 95),
      },
    };
  });
}

// Generate top accounts
function generateTopAccounts(): TopAccount[] {
  return SAMPLE_ACCOUNTS.slice(0, 10).map((account, index) => ({
    rank: index + 1,
    handle: account.handle,
    name: account.name,
    profile_image_url: account.image,
    posts_count: random(10, 150),
    engagement_score: random(60, 98),
    mindshare_percent: random(5, 25),
  }));
}

// Generate top tweets
function generateTopTweets(): TopTweet[] {
  const sampleTweets = [
    "Just discovered @dopamyn_fun and I'm blown away by the potential! 🚀",
    "The mindshare analytics on Dopamyn are next level. This is the future of Web3 growth.",
    "Participated in my first Dopamyn campaign and the experience was seamless. Highly recommend!",
    "Dopamyn is revolutionizing how projects engage with their communities. Game changer!",
    "The ambassador program on Dopamyn is incredible. Real rewards for real engagement.",
    "Been using Dopamyn for a month now and the analytics insights are invaluable.",
    "Dopamyn makes Web3 growth accessible to everyone. Love the platform!",
    "The campaign structure on Dopamyn is so well thought out. Props to the team!",
  ];

  return SAMPLE_ACCOUNTS.slice(0, 8).map((account, index) => ({
    tweet_id: `tweet_${Date.now()}_${index}`,
    author_handle: account.handle,
    author_name: account.name,
    author_image: account.image,
    content: sampleTweets[index] || sampleTweets[0],
    created_at: new Date(Date.now() - random(0, 7) * 24 * 60 * 60 * 1000).toISOString(),
    like_count: random(50, 5000),
    retweet_count: random(10, 500),
    view_count: random(1000, 50000),
    engagement_rate: random(3, 15),
  }));
}

// Generate ambassadors
function generateAmbassadors(): AmbassadorsData {
  const current = SAMPLE_ACCOUNTS.slice(0, 5).map((account) => ({
    handle: account.handle,
    name: account.name,
    profile_image_url: account.image,
    followers_count: random(10000, 200000),
    engagement_score: random(70, 95),
    status: "active" as const,
    reward_earned: `$${random(100, 5000)} USDC`,
  }));

  const potential = SAMPLE_ACCOUNTS.slice(5, 12).map((account) => ({
    handle: account.handle,
    name: account.name,
    profile_image_url: account.image,
    followers_count: random(5000, 150000),
    engagement_score: random(60, 90),
    mindshare_percent: random(3, 20),
    match_score: random(70, 95),
  }));

  return { current, potential };
}

// Generate AI logs
function generateAILogs(): AILogEntry[] {
  const logs: AILogEntry[] = [];
  const hours = [6, 6, 6, 6, 7, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
  const minutes = [19, 20, 25, 30, 5, 15, 20, 10, 25, 5, 30, 15, 45, 20, 10, 35, 50, 15, 30, 5, 40, 25];
  const seconds = [51, 13, 28, 35, 11, 3, 30, 45, 12, 55, 8, 22, 17, 40, 5, 28, 15, 50, 3, 35, 20, 45];

  const userMessages = [
    "Yo @aixbt_agent what is your bullish thesis on $CHAOS",
    "Top Market Cap Movers AI Meme: $ail6z 1.468 | @pmairca $fartcoin 1.458",
    "@aixbt_agent @aixbt check out @BosonProtocol and @FermionProtocol",
  ];

  const agentMessages = [
    "I'm thinking about replying \"let them fade until they get it.\"",
    "This looks good because the reply is a vague, non-specific statement that doesn't engage in or promote any specific trading activities.",
    "I'm thinking about replying \"aixbt volume nearly matches fartcoin. Base + Solana cross-chain mindshare trending. liquidity flywheel in play.\"",
    "This looks good because the tweet simply makes neutral market observations about trading volume and trends without suggesting personal involvement in any trading or token activities.",
  ];

  const systemMessages = [
    "Resuming chat with @Thriv3isPB - interaction #9",
    "Resuming chat with @duckunfiltered - interaction #183",
  ];

  let interactionId = 1;
  for (let i = 0; i < 25; i++) {
    const hour = hours[i % hours.length];
    const minute = minutes[i % minutes.length];
    const second = seconds[i % seconds.length];
    const timestamp = `${hour}:${minute.toString().padStart(2, "0")}:${second.toString().padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;

    if (i % 4 === 0 && systemMessages.length > 0) {
      logs.push({
        timestamp,
        type: "system",
        message: systemMessages[Math.floor(i / 4) % systemMessages.length],
        interaction_id: interactionId++,
      });
    } else if (i % 2 === 0 && userMessages.length > 0) {
      logs.push({
        timestamp,
        type: "user",
        user_handle: SAMPLE_ACCOUNTS[i % SAMPLE_ACCOUNTS.length].handle,
        message: userMessages[i % userMessages.length],
        interaction_id: interactionId,
      });
    } else if (agentMessages.length > 0) {
      logs.push({
        timestamp,
        type: "agent",
        message: agentMessages[i % agentMessages.length],
        interaction_id: interactionId,
      });
    }
  }

  return logs;
}

// Generate activity feed
function generateActivityFeed(): ActivityFeedEntry[] {
  const activities: ActivityFeedEntry[] = [];
  const types: ActivityFeedEntry["type"][] = ["post", "reward", "milestone", "campaign"];

  for (let i = 0; i < 18; i++) {
    const account = SAMPLE_ACCOUNTS[i % SAMPLE_ACCOUNTS.length];
    const type = types[i % types.length];
    const hoursAgo = random(0, 48);

    let description = "";
    let metadata: ActivityFeedEntry["metadata"] = {};

    switch (type) {
      case "post":
        description = `@${account.handle} posted about the project`;
        metadata = { engagement_count: random(100, 5000) };
        break;
      case "reward":
        description = `@${account.handle} won a reward`;
        metadata = { reward_amount: `$${random(50, 2000)} USDC` };
        break;
      case "milestone":
        description = `@${account.handle} reached ${random(1000, 10000)} total engagements`;
        metadata = { engagement_count: random(1000, 10000) };
        break;
      case "campaign":
        description = `New campaign started: "Create to Earn"`;
        break;
    }

    activities.push({
      id: `activity_${i}`,
      type,
      user_handle: account.handle,
      user_name: account.name,
      user_image: account.image,
      description,
      timestamp: new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString(),
      metadata,
    });
  }

  return activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

// Generate analytics data
function generateAnalyticsData(): AnalyticsData {
  const period = "1y" as const;
  const now = Date.now();
  const oneYearAgo = now - 365 * 24 * 60 * 60 * 1000;

  // Generate posts over time (daily data for 1 year)
  const postsOverTime: ChartDataPoint[] = [];
  for (let i = 0; i < 365; i += 7) {
    const date = new Date(oneYearAgo + i * 24 * 60 * 60 * 1000);
    postsOverTime.push({
      date: date.toISOString().split("T")[0],
      followers_count: 0,
      smart_followers_count: 0,
      mindshare: 0,
      value: random(0, 8),
      originalValue: random(0, 8),
    });
  }

  // Generate replies over time
  const repliesOverTime: ChartDataPoint[] = [];
  for (let i = 0; i < 365; i += 7) {
    const date = new Date(oneYearAgo + i * 24 * 60 * 60 * 1000);
    repliesOverTime.push({
      date: date.toISOString().split("T")[0],
      followers_count: 0,
      smart_followers_count: 0,
      mindshare: 0,
      value: random(0, 21),
      originalValue: random(0, 21),
    });
  }

  const geography: AnalyticsData["geography"] = [
    { country: "United States", engagement_count: 250000, percentage: 35 },
    { country: "United Kingdom", engagement_count: 85000, percentage: 12 },
    { country: "Canada", engagement_count: 65000, percentage: 9 },
    { country: "Germany", engagement_count: 55000, percentage: 8 },
    { country: "Australia", engagement_count: 45000, percentage: 6 },
    { country: "France", engagement_count: 40000, percentage: 6 },
    { country: "Japan", engagement_count: 35000, percentage: 5 },
    { country: "Other", engagement_count: 180000, percentage: 25 },
  ];

  return {
    period,
    impressions: 808400,
    engagement_rate: 8.7,
    engagements: 70900,
    profile_visits: 9600,
    verified_followers: "2.7K / 16K",
    replies: 2500,
    likes: 9500,
    reposts: 5500,
    bookmarks: 577,
    shares: 99,
    geography,
    smart_accounts: {
      percentage: 16.9,
      engagement_count: 12000,
      total_engagement: 70900,
    },
    activity_data: {
      posts_over_time: postsOverTime,
      replies_over_time: repliesOverTime,
    },
  };
}

// Generate campaigns (using Quest type)
function generateCampaigns(): Quest[] {
  // Return empty array for now, will be populated from actual API later
  return [];
}

// Main function to get all dummy data
export function getProjectDummyData(projectName: string = "dopamyn_fun"): ProjectDummyData {
  return {
    project: {
      name: "Dopamyn",
      handle: projectName,
      description: "Top 100 eligible Creators on the Dopamyn Leaderboard can earn rewards for crafting content that captures their passion for all things Dopamyn",
      x_account: "@dopamyn_fun",
      logo: "https://pbs.twimg.com/profile_images/1978917050924818432/CB4GB7Hu_400x400.jpg",
      token: {
        symbol: "USDC",
        name: "USD Coin",
        image: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/logo.png", // USDC logo
      },
      reward_pool: "$100K USDC / Month",
      reward_distribution: "Top 100 Creators monthly",
      tags: ["L0/L1", "Post-TGE"],
      activity_period: {
        start: "May 01, 2025",
        end: "TBD",
      },
      vesting_schedule: "No vesting",
      distribution_platform: "Aptos",
    },
    mindshare: {
      period: "30d",
      data: generateMindshareData("30d"),
    },
    top_accounts: generateTopAccounts(),
    top_tweets: generateTopTweets(),
    ambassadors: generateAmbassadors(),
    campaigns: generateCampaigns(),
    ai_logs: generateAILogs(),
    activity_feed: generateActivityFeed(),
    analytics: generateAnalyticsData(),
  };
}


// Followers
// Smart Followers
// Twitter Score - DOPE score 
// Age - token age
// TGE/Pre-TGE
// Narrative
// Chain / MultiChain
// Description - Twitter Bio / AI Bio

// Community members
// Participants
// Number ofCampaigns
