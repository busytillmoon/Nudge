import { ShareSFIcon } from "@/components/icons/share-sf-icon";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import Image from "next/image";
import { useState } from "react";

function PwaInstallDialog({ children }: { children?: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {children}

      <DialogContent className="w-[calc(100%-theme(spacing.8))] rounded-lg bg-primary-card text-primary-text border-[0.5px] border-card-border animate-in zoom-in-75 !duration-350">
        <DialogTitle className="sr-only" />

        <div className="flex justify-center pt-8 pb-4">
          <Image
            className="border-subtle-border border-[0.5px] rounded-lg shadow-lg shadow-black/20 dark:shadow-white/10 "
            src="/icons/icon-512.png"
            alt="Dopamyn App Icon"
            width={64}
            height={64}
          />
        </div>

        <p className="flex-1 min-w-0 text-center pb-4 text-secondary-text">
          In Safari, tap the{" "}
          <ShareSFIcon className="inline-block relative -top-1 size-[1.4em]" />{" "}
          button and choose{" "}
          <span className="font-bold text-primary-text">
            Add to Home Screen.
          </span>
        </p>

        <p className="text-center pb-8 text-secondary-text">
          You'll now be able to use Dopamyn on your Phone with 1 tap.
        </p>
      </DialogContent>
    </Dialog>
  );
}

export { PwaInstallDialog };
