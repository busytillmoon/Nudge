import { cn } from "@/lib/utils";
import React, { ComponentProps, useId } from "react";

function CircularProgressImage({
  imageSrc,
  size = 32,
  strokeWidth = 2,
  progress,
  ...props
}: {
  imageSrc?: string;
  size?: number;
  strokeWidth?: number;
  progress: number;
} & ComponentProps<"img">) {
  const id = useId();
  const clipPath0 = `clipPath0_${id}`;
  const CENTER = size / 2;
  const RADIUS = (size - strokeWidth) / 2;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="order"
    >
      {/* Background ring */}
      <circle
        cx={CENTER}
        cy={CENTER}
        r={RADIUS}
        fill="none"
        strokeWidth={strokeWidth}
        className="stroke-black opacity-20 dark:stroke-white dark:opacity-50"
      />

      <circle
        cx={CENTER}
        cy={CENTER}
        r={RADIUS}
        fill="none"
        strokeWidth={strokeWidth}
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={CIRCUMFERENCE * (1 - progress / 100)}
        transform={`rotate(90 ${CENTER} ${CENTER})`}
        className="stroke-accent-brand"
      />

      {/* Image clip */}
      <defs>
        <clipPath id={clipPath0}>
          <circle cx={CENTER} cy={CENTER} r={RADIUS - strokeWidth / 2} />
        </clipPath>
      </defs>

      <image
        href={imageSrc}
        x={strokeWidth}
        y={strokeWidth}
        width={size - strokeWidth * 2}
        height={size - strokeWidth * 2}
        clipPath={`url(#${clipPath0})`}
        preserveAspectRatio="xMidYMid slice"
      />
    </svg>
  );
}

export default CircularProgressImage;
