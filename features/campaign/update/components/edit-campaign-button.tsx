import { Dialog } from "@/components/ui/dialog";
import { useUser } from "@/lib/auth/context/user-context";
import { isDateLessThan } from "@/lib/date.utils";
import { Quest } from "@/lib/types";
import { cn } from "@/lib/utils";
import * as Slot from "@radix-ui/react-slot";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EditNotAllowedDialog } from "./edit-not-allowed-dialog";

type EditCampaignButtonProps = {
  asChild?: boolean,
  quest: Pick<Quest, "sharable_id" | "start_date" | "end_date" | "creator_x_handle">,
  className?: string,
  children?: React.ReactNode
}

function EditCampaignButton({ asChild, quest, className, children }: EditCampaignButtonProps) {
  const temp__disabled = true;
  const meUser = useUser();
  const router = useRouter();
  const [modal, setModal] = useState<"" | "edit-not-allowed">("");

  const xHandle = meUser.user ? '@' + meUser.user.x_handle : undefined;
  if (xHandle == null) {
    console.info(new Error("invariant: user or user's x handle is null in EditCampaignButton"))
  }

  const { creator_x_handle, start_date } = quest;

  const hasCampaignStarted =
    start_date === undefined
      ? false
      : isDateLessThan(start_date, new Date());

  if (xHandle !== creator_x_handle) {
    return null;
  }

  if (temp__disabled) {
    return null;
  }

  const Comp = asChild ? Slot.Root : "button"

  return (
    <>
      <Comp
        className={cn(
          "bg-dark-alpha-secondary rounded-full border border-dark-alpha-tertiary inline-block p-1.5 box-content",
          className,
        )}
        onClick={(e) => {
          e.stopPropagation();

          if (0 && hasCampaignStarted) {
            setModal("edit-not-allowed");
          } else {
            router.push(`/studio/campaigns/create/new?campaignId=${quest.sharable_id}`);
          }
        }}
      >
        {children}
      </Comp>

      <Dialog
        open={modal === "edit-not-allowed"}
        onOpenChange={() => setModal("")}
      >
        <EditNotAllowedDialog />
      </Dialog>
    </>
  )
}


export { EditCampaignButton };
