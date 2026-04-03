import { fetchQuestDetails } from "@/features/campaign/api";
import { PageWrapper } from "./-page-wrapper";
import { QuestNotFound } from "@/features/campaign/components/campaign-not-found";
import { addDays } from "date-fns";
import { TCampaign } from "@/features/campaign/schema";
import { toCampaignDto } from "@/features/campaign/dto";
import { MIN_DM_REWARD_DISPLAY } from "@/lib/constants";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

function createNewCampaign() {
  const campaign: TCampaign = {
    title: "ragalo",
    blockchain: "base",
    creator_x_handle: "",
    reward_pool: 10,
    total_users_to_reward: 1,
    start_date: new Date().toISOString(),
    end_date: addDays(new Date(), 3).toISOString(),
    tasks: [],
    reward_system: "" as TCampaign["reward_system"],
    kolListFile: null,
    kolListData: [],
    eligibility_type: "filters",
    is_raffle: false,
    min_followers: 0,
    min_smart_followers: 0,
    is_smart_account: false,
    is_verified_account: false,
    eligibleKolListFile: null,
    eligibleKolListData: [],
    addons: {
      dm_service: false,
      dm_reward_per_action: MIN_DM_REWARD_DISPLAY,
      dm_dope_points_per_action: null,
      dm_reach_count: null,
      dm_service_campaign: {
        eligibility_type: "filters",
        min_followers: 0,
        min_smart_followers: 0,
        is_smart_account: false,
        is_verified_account: false,
        eligibleKolListData: [],
        target_locations: [],
        account_age: undefined,
      },
    },
  }

  return campaign
}

export default async function Page({ searchParams }: Props) {
  const { campaignId } = await searchParams

  if (campaignId) {
    const campaign = await fetchQuestDetails(campaignId.toString()).then((quest) => quest && toCampaignDto(quest))

    if (campaign == null) {
      return (
        <QuestNotFound />
      )
    }

    return (
      <PageWrapper campaign={campaign} />
    );
  }

  return (
    <PageWrapper campaign={createNewCampaign()} />
  );
}
