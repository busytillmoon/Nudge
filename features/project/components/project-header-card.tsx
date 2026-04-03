"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProjectData } from "../types";
import { XLogo } from "@/components/icons/x-logo";
import { ExternalLink, Users, Calendar, Coins, Gift, Sparkles, ArrowLeft, FileText } from "@/components/icons";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useDominantColor } from "@/hooks/useDominantColor";
import { motion } from "framer-motion";
import { BackButton } from "@/components/back-button";
import { HeaderBackground } from "@/components/HeaderBackground";

interface ProjectHeaderCardProps {
  project: ProjectData;
}

// Parse reward pool to extract amount and token
function parseRewardPool(rewardPool: string): { amount: string; token: string; period?: string } {
  // Match patterns like "$100K USDC / Month" or "$100,000 USDC"
  const match = rewardPool.match(/\$?([\d.,]+[KM]?)\s*([A-Z]+)\s*(?:\/\s*(\w+))?/i);
  if (match) {
    return {
      amount: match[1],
      token: match[2],
      period: match[3] || undefined,
    };
  }
  // Fallback: try to extract just the number
  const numberMatch = rewardPool.match(/([\d.,]+[KM]?)/);
  return {
    amount: numberMatch ? numberMatch[1] : rewardPool,
    token: "",
  };
}

// Animated number counter component
function AnimatedNumber({ value, duration = 2000 }: { value: string; duration?: number }) {
  const [displayValue, setDisplayValue] = useState("0");
  const numericValue = parseFloat(value.replace(/[^0-9.]/g, "")) || 0;
  const hasK = value.toUpperCase().includes("K");
  const hasM = value.toUpperCase().includes("M");

  useEffect(() => {
    let startTime: number;
    const startValue = 0;
    const endValue = numericValue;

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      
      // Easing function
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const currentValue = startValue + (endValue - startValue) * easeOutQuart;
      
      if (hasK) {
        setDisplayValue(`${(currentValue / 1000).toFixed(1)}K`);
      } else if (hasM) {
        setDisplayValue(`${(currentValue / 1000000).toFixed(1)}M`);
      } else {
        setDisplayValue(Math.floor(currentValue).toLocaleString());
      }

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        if (hasK) {
          setDisplayValue(`${(endValue / 1000).toFixed(1)}K`);
        } else if (hasM) {
          setDisplayValue(`${(endValue / 1000000).toFixed(1)}M`);
        } else {
          setDisplayValue(Math.floor(endValue).toLocaleString());
        }
      }
    };

    requestAnimationFrame(animate);
  }, [value, numericValue, hasK, hasM, duration]);

  return <span>{displayValue}</span>;
}

export function ProjectHeaderCard({ project }: ProjectHeaderCardProps) {
  const router = useRouter();
  const rewardInfo = parseRewardPool(project.reward_pool);
  const { dominantColor } = useDominantColor(project.logo);

  // Cursor trail color from dominant color (shared via HeaderBackground)
  const getCursorColor = () => {
    if (!dominantColor || dominantColor === "#000000") {
      return "hsla(0, 50%, 50%, 0.15)";
    }
    const hex = dominantColor.replace("#", "");
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    if (max !== min) {
      const d = max - min;
      switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
        case g: h = ((b - r) / d + 2) / 6; break;
        case b: h = ((r - g) / d + 4) / 6; break;
      }
    }
    return `hsla(${Math.round(h * 360)}, 50%, 50%, 0.15)`;
  };

  // Generate gradient background based on logo color (similar to QuestCard)
  const getGradientBackground = () => {
    if (!dominantColor || dominantColor === "#000000") {
      // Use red as fallback (brand color)
      return "radial-gradient(ellipse at center top, rgba(219, 68, 70, 0.3) 0%, rgba(219, 68, 70, 0.2) 25%, rgba(219, 68, 70, 0.15) 40%, rgba(219, 68, 70, 0.1) 70%, transparent 85%)";
    }

    // Create a lighter, more vibrant version of the dominant color
    const hex = dominantColor;
    const rgb = parseInt(hex.slice(1), 16);
    const r = (rgb >> 16) & 255;
    const g = (rgb >> 8) & 255;
    const b = rgb & 255;

    // Calculate brightness and create lighter variant for darker colors
    const brightness = (r + g + b) / 3;
    const isDarkColor = brightness < 100;

    if (isDarkColor) {
      // For dark colors, create a lighter, more vibrant version
      const lightenFactor = 1.8;
      const lightR = Math.min(255, Math.round(r * lightenFactor));
      const lightG = Math.min(255, Math.round(g * lightenFactor));
      const lightB = Math.min(255, Math.round(b * lightenFactor));
      const lightHex = `#${lightR.toString(16).padStart(2, "0")}${lightG
        .toString(16)
        .padStart(2, "0")}${lightB.toString(16).padStart(2, "0")}`;

      return `radial-gradient(ellipse at center top, ${lightHex}70 0%, ${lightHex}50 25%, ${lightHex}30 40%, ${hex}20 70%, transparent 85%)`;
    } else {
      // For bright colors, use original color with adjusted opacity
      return `radial-gradient(ellipse at center top, ${hex}30 0%, ${hex}20 25%, ${hex}15 50%, transparent 80%)`;
    }
  };

  const gradientBg = getGradientBackground();
  const particleColor = dominantColor && dominantColor !== "#000000" ? dominantColor : "#DB4446";

  return (
    <HeaderBackground
      gradientBg={gradientBg}
      particleColor={particleColor}
      cursorColor={getCursorColor()}
    >
      {/* Top Navigation Bar */}
      <div className="relative py-2 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            {/* Back Button */}
            <BackButton>Back</BackButton>

            {/* LIVE Button */}
            <Button
              variant="outline"
              size="xs"
              className="bg-secondary-bg/90 dark:bg-primary-bg/80 backdrop-blur-sm border-primary-border text-primary-text rounded-full hover:bg-secondary-bg dark:hover:bg-secondary-bg px-3 py-1"
            >
              <span className="text-xs">((•))</span>
              <span className="ml-1 text-xs">LIVE</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="relative pb-4 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl p-4 md:p-5">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Left Section - Graphic */}
            <div className="flex-shrink-0 lg:w-48 flex items-center justify-center">
              <div className="relative w-full max-w-[120px]">
                {/* Stylized Graphic */}
                <div className="relative flex flex-col items-center">
                  {/* Main Circle with Logo */}
                  <div className="relative w-24 h-24 flex items-center justify-center mb-2">
                    {project.logo ? (
                      <div className="w-full h-full rounded-lg border-2 border-primary-border bg-secondary-bg dark:bg-secondary-bg flex items-center justify-center overflow-hidden">
                        <Image
                          src={project.logo}
                          alt={`${project.name} logo`}
                          width={96}
                          height={96}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      </div>
                    ) : (
                      <div className="w-full h-full rounded-full border-2 border-primary-border bg-secondary-bg dark:bg-secondary-bg flex items-center justify-center">
                        <span className="text-3xl font-bold text-primary-text">
                          {project.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  {/* Stacked Cylindrical Shapes (Pedestal) */}
                  {/* <div className="flex flex-col items-center gap-0.5">
                    <div className="w-16 h-3 bg-secondary-bg dark:bg-neutral-border rounded-full border border-primary-border/20" />
                    <div className="w-20 h-4 bg-neutral-border dark:bg-secondary-bg rounded-full border border-primary-border/20" />
                    <div className="w-24 h-5 bg-secondary-bg/80 dark:bg-neutral-border rounded-full border border-primary-border/20" />
                  </div> */}
                  
                  {/* Decorative Elements - Clouds and Stars */}
                  {/* <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-2 left-4 w-1.5 h-1.5 bg-secondary-bg dark:bg-primary-text/40 rounded-full" />
                    <div className="absolute top-6 right-6 w-1 h-1 bg-secondary-bg dark:bg-primary-text/40 rounded-full" />
                    <div className="absolute bottom-12 left-6 w-1 h-1 bg-secondary-bg dark:bg-primary-text/40 rounded-full" />
                    <div className="absolute bottom-8 right-4 w-1.5 h-1.5 bg-secondary-bg dark:bg-primary-text/40 rounded-full" />
                  </div> */}
                </div>
              </div>
            </div>

            {/* Right Section - Content */}
            <div className="flex-1 space-y-2">
              {/* Rewards Button */}
              <div>
                <Button
                  variant="outline"
                  size="xs"
                  className="bg-secondary-bg/90 dark:bg-primary-bg/50 backdrop-blur-sm border-primary-border text-primary-text rounded-full hover:bg-secondary-bg dark:hover:bg-secondary-bg px-3 py-1"
                  onClick={() => {
                    window.open(`https://x.com/${project.x_account.replace("@", "")}`, "_blank");
                  }}
                >
                  <motion.div
                    animate={{
                      rotate: [0, -10, 10, -10, 0],
                    }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                      repeatDelay: 2,
                      ease: "easeInOut",
                    }}
                  >
                    <Gift className="w-3 h-3" />
                  </motion.div>
                  <span className="ml-1.5 text-xs">Rewards: {rewardInfo.amount} {rewardInfo.token} </span>
                  <span className="ml-1 text-xs">&gt;</span>
                </Button>
              </div>

              {/* Title with Sparkles */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-primary-text">
                  {project.name}
                </h1>
                <motion.div
                  animate={{
                    rotate: [0, 10, -10, 0],
                    scale: [1, 1.2, 1],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    repeatDelay: 0.5,
                    ease: "easeInOut",
                  }}
                >
                  {/* <Sparkles className="w-4 h-4 text-yellow fill-yellow" /> */}
                </motion.div>
                <motion.div
                  animate={{
                    rotate: [0, -10, 10, 0],
                    scale: [1, 1.2, 1],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    repeatDelay: 1,
                    ease: "easeInOut",
                  }}
                >
                  <Sparkles className="w-4 h-4 text-yellow fill-yellow" />
                </motion.div>
              </div>

              {/* Description */}
              <p className="text-secondary-text text-sm leading-relaxed max-w-3xl line-clamp-2">
                {project.description}
              </p>

              {/* Statistics */}
              <div className="flex items-center gap-4 flex-wrap">
                {/* Chads/Users - Cat Paw Icon */}
                <div className="flex items-center gap-1.5 text-secondary-text">
                  <svg
                    className="w-4 h-4"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    {/* Cat paw print */}
                    <circle cx="9" cy="13" r="2.5" />
                    <circle cx="15" cy="13" r="2.5" />
                    <circle cx="7.5" cy="17" r="2" />
                    <circle cx="16.5" cy="17" r="2" />
                    <ellipse cx="12" cy="19" rx="3" ry="2" />
                  </svg>
                  <span className="text-xs font-medium">
                    {project.reward_distribution.includes("Top") 
                      ? project.reward_distribution.replace("Top ", "").replace(" Creators", "")
                      : "1521"} Chads
                  </span>
                </div>

                {/* Quests */}
                <div className="flex items-center gap-1.5 text-secondary-text">
                  <FileText className="w-4 h-4" />
                  <span className="text-xs font-medium">6 Quests</span>
                </div>

                {/* Project Tag */}
                <div className="flex items-center gap-2">
                  {project.logo ? (
                    <Image
                      src={project.logo}
                      alt={`${project.name} logo`}
                      width={20}
                      height={20}
                      className="rounded-lg border border-primary-border"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="w-5 h-5 rounded-full bg-primary-border flex items-center justify-center border border-primary-border">
                      <span className="text-xs font-bold text-primary-text">
                        {project.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                  <span className="text-sm font-medium text-secondary-text">
                    {project.tags[0] || project.name}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
    </HeaderBackground>
  );
}
