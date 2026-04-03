import { Select } from "../../table/select";
import {
  ArrowDownUpIcon,
  EyeIcon,
} from "@/components/icons";
import { useCampaignsCtx } from "./campaigns-context";

function FollowersCampaignsFilter() {
  const { sort, setSort, filter, setFilter, setSearchText } = useCampaignsCtx();

  return (
    <div className="flex gap-2">
      <Select
        value={sort}
        onValueChange={setSort}
        accessory={<ArrowDownUpIcon className="size-[1.2em] mr-1.5" />}
      >
        <Select.Item value="launched_desc">Recently launched</Select.Item>

        <Select.Item value="participants_desc">Most participants</Select.Item>

        <Select.Item value="reward_desc">Highest reward</Select.Item>

        <Select.Item value="launched_asc">Oldest</Select.Item>

        <Select.Item value="participants_asc">Least participants</Select.Item>

        <Select.Item value="reward_asc">Lowest reward</Select.Item>
      </Select>

      <Select
        value={filter}
        onValueChange={setFilter}
        accessory={<EyeIcon className="size-[1.2em] mr-1.5" />}
      >
        <Select.Item value="all">All</Select.Item>
        <Select.Item value="first_come">FCFS</Select.Item>
        <Select.Item value="raffle">Raffle</Select.Item>
        <Select.Item value="custom_reward">Custom reward</Select.Item>
      </Select>
    </div>
  );
}

export { FollowersCampaignsFilter };
