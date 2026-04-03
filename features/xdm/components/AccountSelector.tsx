"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { XdmAccount } from "../types";

interface AccountSelectorProps {
  accounts: XdmAccount[];
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
}

export function AccountSelector({
  accounts,
  value,
  onValueChange,
  disabled,
}: AccountSelectorProps) {
  if (accounts.length <= 1) return null;

  return (
    <div>
      <label className="text-sm font-medium mb-1.5 block">Send from</label>
      <Select value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectTrigger>
          <SelectValue placeholder="Select account" />
        </SelectTrigger>
        <SelectContent>
          {accounts
            .filter((a) => a.dm_connected)
            .map((account) => (
              <SelectItem key={account.x_id} value={account.x_id}>
                @{account.x_handle} ({account.daily_remaining}/{account.daily_limit} remaining)
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
    </div>
  );
}
