import { Check, Save } from "@/components/icons";

type Props = {
  onClick: () => void;
  isSaved: boolean;
};

function SaveCampaignDraftButton({
  onClick,
  isSaved,
}: Props) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex h-9 items-center gap-2 rounded-md border border-subtle-border bg-secondary-bg px-3 text-sm font-medium text-primary-text transition-colors enabled:hover:border-red enabled:hover:text-red enabled:hover:bg-tertiary-bg disabled:cursor-default disabled:opacity-90`}
      type="button"
      disabled={isSaved}
    >
      {isSaved ? (
        <>
          <Check className="h-4 w-4 animate-in zoom-in-50 duration-200" />
          <span>Saved</span>
        </>
      ) : (
        <>
          <Save className="h-4 w-4" />
          <span>Save Draft</span>
        </>
      )}
    </button>
  );

}

export { SaveCampaignDraftButton }
