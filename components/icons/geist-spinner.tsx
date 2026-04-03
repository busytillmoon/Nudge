import React from "react";
import { cn } from "@/lib/utils";

type Props = {
  className?: string;
};

type NativeAttrs = Omit<React.HTMLAttributes<any>, keyof Props>;
export type SpinnerProps = Props & NativeAttrs;

const getSpans = (theme: string) => {
  return [...new Array(12)].map((_, index) => (
    <span
      key={`spinner-${index}`}
      style={{
        animationDelay: `-${1.2 - index * 0.1}s`,
        transform: `rotate(${index * 30}deg) translate(146%)`,
      }}
      className={cn(
        "bg-current absolute top-[-3.9%] w-[24%] h-[8%] left-[-10%] rounded-sm animate-geist-spinner-piece"
      )}
    ></span>
  ));
};

const GeistSpinner: React.FC<SpinnerProps> = ({ className }: Props) => {
  return (
    <div className={cn("size-4", className)}>
      <div className={cn("relative size-4 z-10 left-1/2 top-1/2", className)}>
        {getSpans("white")}
      </div>
    </div>
  );
};

export { GeistSpinner };
