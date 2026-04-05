import { useIsMobile } from "@/hooks/use-mobile";
import { getDeviceType, getIsPwa } from "@/lib/utils";
import { XIcon } from "@/components/icons";
import { useEffect, useMemo, useRef, useState } from "react";
import { DialogTrigger } from "@/components/ui/dialog";
import { AnimatePresence, motion } from "framer-motion";

const key = "PWA_INSTALL_BANNER";
const getStorage = () => {
  if (typeof window === "undefined") {
    return false;
  }

  const parsed = JSON.parse(window.localStorage.getItem(key) ?? "false");

  return Boolean(parsed);
};

const updateStorage = (value: boolean) => {
  return localStorage.setItem(key, JSON.stringify(value));
};

function PwaInstallBanner({
  onBannerVisible,
}: {
  onBannerVisible?: InnerProps["onBannerVisible"];
  onBannerHidden?: InnerProps["onBannerHidden"];
}) {
  const [canShow, setCanShow] = useState(() => {
    const hasShown = getStorage();
    if (hasShown) {
      return false;
    }

    // Always show banner on iPhone
    if (getDeviceType() === "iphone") {
      return true;
    }

    // Show banner on Android only after the 'beforeinstallprompt'
    return false;
  });
  const [isOpen, setIsOpen] = useState(true);
  const isMobile = useIsMobile();
  const isPwa = useMemo(() => getIsPwa(), []);
  const eventRef = useRef<Event | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      console.log("beforeinstallprompt");
      e.preventDefault();

      const hasShown = getStorage();
      if (hasShown) return;

      eventRef.current = e;
      setCanShow(true);
    };

    window.addEventListener("beforeinstallprompt", handler);

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!isMobile || isPwa) return null;

  if (!canShow) return null;

  return (
    <AnimatePresence>
      {isOpen && <Inner {...{ eventRef, setIsOpen, onBannerVisible }} />}
    </AnimatePresence>
  );
}

type InnerProps = {
  eventRef: React.RefObject<Event | null>;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onBannerVisible?: () => void;
  onBannerHidden?: () => void;
};

function Inner({
  eventRef,
  setIsOpen,
  onBannerVisible,
  onBannerHidden,
}: InnerProps) {
  const onBannerVisibleRef = useRef(onBannerVisible);
  const onBannerHiddenRef = useRef(onBannerHidden);

  useEffect(() => {
    onBannerVisibleRef.current?.();

    return () => onBannerHiddenRef.current?.();
  }, []);

  return (
    <motion.div
      className="fixed bottom-0 left-0 right-0 flex justify-between min-h-0 items-stretch bg-primary-card text-primary-text border-t border-neutral-border overflow-hidden z-50"
      initial={{ height: 0 }}
      animate={{ height: 48 }}
      exit={{ height: 0 }}
    >
      <div className="flex flex-row items-center gap-2 p-2">
        <img src="/icons/nudge/nudge-mark.svg" alt="" aria-hidden="true" width={24} height={24} className="h-6 w-6" />
        <div className="flex flex-col items-start">
          <p className="text-xs font-bold ">
            Add Nudge app to home screen.
          </p>
          <p className="text-xs text-left">1-tap access on your phone </p>
        </div>
      </div>
      <div className="flex items-center">
        <DialogTrigger asChild>
          <button
            className="mr-3 pl-3"
            onClick={(e) => {
              if (getDeviceType() === "iphone") {
                return;
              }

              e.preventDefault();
              const event = eventRef.current;
              if (
                !event ||
                !("prompt" in event) ||
                typeof event.prompt !== "function"
              ) {
                return;
              }

              event.prompt();
            }}
          >
            <span className="!text-xs inline-block bg-red rounded-full text-white px-4 py-1.5">
              Install
            </span>
          </button>
        </DialogTrigger>

        <button
          className="pr-1.5"
          onClick={() => {
            setIsOpen(false);
            updateStorage(true);
          }}
        >
          <XIcon className="size-4" />
        </button>
      </div>
    </motion.div>
  );
}

export { PwaInstallBanner };
