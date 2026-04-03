import { Form } from "@/components/ui/form";
import { createContext, use, useMemo } from "react";
import { FormProviderProps, useFormContext, useWatch } from "react-hook-form";
import { TCampaign } from "../../schema";
import { isDateLessThan } from "@/lib/date.utils";

const CampaignFormCtx = createContext<{
  isUpdateAction?: boolean;
} | undefined>(undefined);

type Props =
  FormProviderProps<TCampaign> &
  {
    isUpdateAction?: boolean;
  }

function CampaignForm({ isUpdateAction, ...form }: Props) {
  return (
    <CampaignFormCtx.Provider value={{ isUpdateAction }}>
      <Form {...form} />
    </CampaignFormCtx.Provider>
  );
}

function useCampaignForm() {
  const ctxValue = use(CampaignFormCtx);
  if (!ctxValue) {
    throw new Error("useCampaignForm must be used within <CampaignForm>");
  }

  const form = useFormContext<TCampaign>();

  const [start_date] = useWatch({
    name: ["start_date"],
    control: form.control,
  })

  const hasCampaignStarted = isDateLessThan(start_date, new Date())

  const isTempDisabled = ctxValue.isUpdateAction;

  return {
    ...ctxValue,
    isTempDisabled,
    hasCampaignStarted,
    form,
  }
}

export { CampaignForm, useCampaignForm };
