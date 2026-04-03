"use client";

import * as CnPopover from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { TelegramBtn } from "./telegram-btn";
import { CheckIcon, EraserIcon } from "@/components/icons";
import AlertFillIcon from "@/components/icons/alert-fill-icon";
import {
  BellOffAnimatedIcon,
  BellShadowIcon,
  ControlHandle,
} from "@/components/icons/bell-icon";
import { useEffect, useRef, useState } from "react";
import TelegramProfileBanner from "./telegram-profile-banner";
import DotIcon from "@/components/icons/dot-icon";
import { useUser } from "@/lib/auth/context/user-context";
import Image from "next/image";

const NOTIFICATION_ROW_CLASSNAME =
  "flex w-full items-center gap-2.5 rounded-[16px] px-3 py-2.5 text-left text-[13px] font-medium text-primary-text transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)]";
const SECTION_LABEL_CLASSNAME =
  "px-0.5 text-[12px] font-medium leading-4 text-tertiary-text";

function NotificationItem({ message }: { message?: string }) {
  return (
    <li>
      <div className={NOTIFICATION_ROW_CLASSNAME}>
        <span className="inline-block size-2.5 rounded-full bg-red" />
        <p className="text-[13px] text-primary-text">{message}</p>
      </div>
    </li>
  );
}

function Header() {
  const { user } = useUser();
  const hasConnectTelegram = !!user?.tg_username;
  const control = useRef<ControlHandle>(null);

  useEffect(() => {
    control.current?.startAnimation();
  }, []);

  return (
    <div className="rounded-[16px] px-3 py-2.5">
      <div className="flex items-start gap-3">
        {hasConnectTelegram ? (
          <span className="relative flex size-10 shrink-0 items-center justify-center text-green">
            <BellShadowIcon className="h-8 w-8" />
            <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-current">
              <CheckIcon className="h-2.5 w-2.5 text-white" />
            </span>
          </span>
        ) : (
          <span className="relative flex size-10 shrink-0 items-center justify-center text-red">
            <BellOffAnimatedIcon ref={control} className="h-8 w-8" />
            <AlertFillIcon
              className="absolute -right-0.5 -top-0.5"
              exclaimClassName="text-white"
            />
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[15px] font-semibold text-primary-text">
              Alert bot
            </p>
            <span className="text-[15px] font-semibold text-secondary-text">
              {hasConnectTelegram ? "On" : "Off"}
            </span>
          </div>
          <p className="mt-0.5 text-[13px] leading-5 text-secondary-text">
            {hasConnectTelegram
              ? "Click your handle to switch the connected Telegram account"
              : "Telegram bot not connected"}
          </p>
        </div>
      </div>
    </div>
  );
}

function Empty() {
  return (
    <div className="w-full h-full flex items-center justify-center">
      <p className="text-[13px] text-secondary-text">No notifications yet</p>
    </div>
  );
}

const mockNotifications = [
  {
    id: "1",
    message: "New Notification Msg.",
  },
];

function MainNavNotificationContent({
  className,
  ...props
}: React.ComponentProps<typeof CnPopover.PopoverContent>) {
  const [messages, setMessages] = useState(mockNotifications);
  const { user } = useUser();

  const hasNotification = messages.length === 0;
  const hasConnectTelegram = !!user?.tg_username;

  return (
    <CnPopover.PopoverContent
      className={cn(
        "dropdown-surface w-[320px] overflow-hidden rounded-[22px] border border-[var(--table-chip-border)] p-1.5 text-primary-text shadow-[var(--shadow-md)]",
        className
      )}
      {...props}
    >
      <Header />

      <div role="divider" className="mx-1.5 border-b border-subtle-border/80" />

      <div className="space-y-4 px-3 pb-2.5 pt-2.5">
        <section className="space-y-2.5">
          <p className={SECTION_LABEL_CLASSNAME}>Telegram</p>
          {hasConnectTelegram ? <TelegramProfileBanner /> : <TelegramBtn />}
        </section>

        <div role="divider" className="border-b border-subtle-border/80" />

        <section className="space-y-2.5">
          <p className={SECTION_LABEL_CLASSNAME}>Notifications</p>
          <ul className="space-y-0.5">
            {hasNotification ? (
              <Empty />
            ) : (
              messages.map(({ message }, i) => (
                <NotificationItem key={i} message={message} />
              ))
            )}
          </ul>
        </section>
      </div>

      <div role="divider" className="mx-1.5 border-b border-subtle-border/80" />

      <div className="px-3 py-2">
        <button
          className={cn(
            "inline-flex items-center rounded-[12px] px-3 py-2 text-[13px] font-medium text-primary-text transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)]",
            "disabled:opacity-30 disabled:pointer-events-none"
          )}
          disabled={hasNotification}
          title="Clear all notifications"
          onClick={() => setMessages([])}
        >
          <EraserIcon className="mr-2 size-3" />
          Clear notifications
        </button>
      </div>
    </CnPopover.PopoverContent>
  );
}

function MainNavNotification({
  triggerClassName,
}: {
  triggerClassName?: string;
}) {
  const [accessory, setAccessory] = useState<string | undefined>(undefined);
  const [messages] = useState(mockNotifications);
  const LAST_READ_STORAGE_KEY = "main_nav_notification";

  useEffect(() => {
    const lastReadNotification = (() => {
      try {
        return JSON.parse(
          localStorage.getItem(LAST_READ_STORAGE_KEY) ?? "null"
        );
      } catch {
        return null;
      }
    })();
    const lastNotification = messages.at(-1);

    if (lastNotification && lastReadNotification !== lastNotification.id) {
      setAccessory("dot");
    }
  }, [messages]);

  return (
    <CnPopover.Popover>
      <CnPopover.PopoverTrigger
        className={cn(
          "topbar-icon-btn relative hidden md:inline-flex",
          triggerClassName
        )}
        onClick={() => {
          const lastNotification = messages.at(-1);
          if (!lastNotification) return;

          setAccessory(undefined);
          localStorage.setItem(LAST_READ_STORAGE_KEY, lastNotification?.id);
        }}
      >
        <Image
          src="/icons/bell-fill.svg"
          alt=""
          width={16}
          height={16}
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        />

        {accessory && (
          <span className="absolute z-10 top-0 right-0 text-accent-brand">
            {accessory === "dot" ? (
              <DotIcon className="size-2.5 ring-2 ring-primary-bg rounded-full" />
            ) : accessory === "alert" ? (
              <AlertFillIcon
                className="size-2.5 ring-2 ring-primary-bg rounded-full text-red"
                exclaimClassName="fill-white"
              />
            ) : null}
          </span>
        )}
      </CnPopover.PopoverTrigger>

      <MainNavNotificationContent
        side="bottom"
        align="end"
        sideOffset={10}
        className="w-[320px]"
      />
    </CnPopover.Popover>
  );
}

export { MainNavNotificationContent, MainNavNotification };
