"use client";

import React, { useId } from "react";

type IconProps = {
  color?: string;
  width?: string;
  height?: string;
} & React.SVGProps<SVGSVGElement>;

const DopamynIcon: React.FC<IconProps> = ({
  width = "24",
  height = "24",
  ...props
}) => {
  // Use React's useId() for stable, hydration-safe unique IDs
  const uniqueId = useId().replace(/:/g, ""); // Remove colons that useId might include
  const gradientId0 = `paint0_linear_${uniqueId}`;
  const gradientId1 = `paint1_linear_${uniqueId}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M18.5481 11.1013C19.8849 9.24377 19.4644 6.69461 17.6085 5.40601C15.7521 4.11906 13.1633 4.58093 11.8248 6.43794L9.5909 9.54055L16.3136 14.2028L18.5475 11.1002L18.5481 11.1013Z"
        fill={`url(#${gradientId0})`}
      />
      <path
        d="M11.4873 18.3264C9.65426 19.7127 7.05891 19.3892 5.68802 17.6051C4.31766 15.8194 4.69243 13.2494 6.52385 11.8625L9.58447 9.54713L14.5469 16.0116L11.4862 18.3269L11.4873 18.3264Z"
        fill={`url(#${gradientId1})`}
      />
      <defs>
        <linearGradient
          id={gradientId0}
          x1="10.9"
          y1="7.23318"
          x2="18.2333"
          y2="11.9999"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#8A393A" />
          <stop offset="1" stopColor="#F0595B" />
        </linearGradient>
        <linearGradient
          id={gradientId1}
          x1="6.13346"
          y1="12"
          x2="11.0496"
          y2="18.6205"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#BFBFBF" />
          <stop offset="1" stopColor="white" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export default DopamynIcon;

