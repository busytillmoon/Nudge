import * as Cn from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { CheckIcon } from "@/components/icons";
import React from "react";

type SelectProps = {
  open?: boolean;
  onOpenChange?: (value: boolean) => void;
  className?: string;
  children: React.ReactNode;
  accessory?: React.ReactNode;
  trigger?: React.ReactNode;
  value: string | undefined;
  onValueChange: (value: string) => void;
};

function Select({
  open,
  onOpenChange,
  accessory,
  trigger,
  className,
  children,
  value,
  onValueChange,
}: SelectProps) {
  return (
    <Cn.Select
      open={open}
      onOpenChange={onOpenChange}
      value={value}
      onValueChange={onValueChange}
    >
      <Cn.SelectTrigger asChild>
        <button
          className={cn(
            "!w-fit rounded-lg text-xs h-8 overflow-hidden",
            "gap-2 [&>span]:flex-1 [&>span]:text-left",
            className
          )}
        >
          {accessory}
          {trigger ? (
            trigger
          ) : (
            <>
              <Cn.SelectValue placeholder="" />
              <Cn.SelectChevronDown />
            </>
          )}
        </button>
      </Cn.SelectTrigger>

      <Cn.SelectContent className="border-subtle-border">
        {children}
      </Cn.SelectContent>
    </Cn.Select>
  );
}

type SelectItemProps = React.ComponentProps<typeof Cn.SelectItem>;

Select.Item = function SelectItem({ ...props }: SelectItemProps) {
  return <Cn.SelectItem showCheckIcon={false} {...props} />;
};

Select.CustomItem = function SelectCustomItem({
  className,
  children,
  showCheckIcon,
  ...props
}: {
  showCheckIcon?: boolean;
} & React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "h-8 px-2 rounded-md hover:bg-subtle-bg flex items-center text-sm select-none",
        className
      )}
      {...props}
    >
      {showCheckIcon === true ? (
        <CheckIcon className="inline-block size-[1em] mr-1" />
      ) : showCheckIcon === false ? (
        <span className="inline-block size-[1em] mr-1" />
      ) : null}

      {children}
    </div>
  );
};

export { Select };
