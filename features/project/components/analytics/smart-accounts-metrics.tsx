"use client";

import { Card } from "@/components/ui/card";
import { SmartAccountsData } from "../../types";
import { Users, TrendingUp } from "@/components/icons";
import { motion } from "framer-motion";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from "recharts";

interface SmartAccountsMetricsProps {
  smartAccounts: SmartAccountsData;
}

const COLORS = ["#00D992", "#8a8f97"];

// Animated icon wrapper component
function AnimatedIcon({ 
  icon: Icon, 
  className,
  animationType = 'pulse'
}: { 
  icon: React.ComponentType<{ className?: string }>; 
  className?: string;
  animationType?: 'pulse' | 'rotate' | 'bounce' | 'scale';
}) {
  const animations = {
    pulse: {
      scale: [1, 1.1, 1],
      transition: {
        duration: 2,
        repeat: Infinity,
      },
    },
    rotate: {
      rotate: [0, 360],
      transition: {
        duration: 3,
        repeat: Infinity,
      },
    },
    bounce: {
      y: [0, -4, 0],
      transition: {
        duration: 1.5,
        repeat: Infinity,
      },
    },
    scale: {
      scale: [1, 1.15, 1],
      transition: {
        duration: 2.5,
        repeat: Infinity,
      },
    },
  };

  // @ts-ignore - framer-motion animation types are compatible at runtime
  const animationValue = animations[animationType];
  
  return (
    <motion.div animate={animationValue}>
      <Icon className={className} />
    </motion.div>
  );
}

export function SmartAccountsMetrics({
  smartAccounts,
}: SmartAccountsMetricsProps) {
  const pieData: Array<{ name: string; value: number; percentage: number }> = [
    {
      name: "Smart Accounts",
      value: smartAccounts.engagement_count,
      percentage: smartAccounts.percentage,
    },
    {
      name: "Regular Accounts",
      value:
        smartAccounts.total_engagement - smartAccounts.engagement_count,
      percentage: 100 - smartAccounts.percentage,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Percentage Card */}
      <Card className="bg-secondary-bg border-neutral-border hover:scale-[1.02] transition-all duration-200">
        <div className="p-4 space-y-3">
          <div className="flex items-center gap-2 text-secondary-text">
            <AnimatedIcon icon={Users} className="w-5 h-5" animationType="scale" />
            <span className="text-sm font-medium">Smart Accounts</span>
          </div>
          <div className="text-3xl font-bold text-primary-text">
            {smartAccounts.percentage.toFixed(1)}%
          </div>
          <div className="text-sm text-secondary-text">
            of total engagement from smart accounts
          </div>
        </div>
      </Card>

      {/* Engagement Card */}
      <Card className="bg-secondary-bg border-neutral-border hover:scale-[1.02] transition-all duration-200">
        <div className="p-4 space-y-3">
          <div className="flex items-center gap-2 text-secondary-text">
            <AnimatedIcon icon={TrendingUp} className="w-5 h-5" animationType="bounce" />
            <span className="text-sm font-medium">Smart Account Engagement</span>
          </div>
          <div className="text-3xl font-bold text-primary-text">
            {smartAccounts.engagement_count.toLocaleString()}
          </div>
          <div className="text-sm text-secondary-text">
            out of {smartAccounts.total_engagement.toLocaleString()} total
          </div>
        </div>
      </Card>

      {/* Pie Chart */}
      <Card className="bg-secondary-bg border-neutral-border md:col-span-2">
        <div className="p-4">
          <h3 className="text-lg font-semibold text-primary-text mb-4">
            Engagement Distribution
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                // @ts-expect-error - recharts PieLabelRenderProps type doesn't match our custom data structure
                label={(props: { name?: string; value?: number; [key: string]: unknown }) => {
                  const { name, value } = props;
                  if (!name || value === undefined) return '';
                  const total = pieData.reduce((sum, d) => sum + d.value, 0);
                  const percentage = total > 0 ? (value / total) * 100 : 0;
                  return `${name}: ${percentage.toFixed(1)}%`;
                }}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--secondary-bg)",
                  border: "1px solid var(--neutral-border)",
                  borderRadius: "8px",
                  color: "var(--primary-text)",
                }}
                formatter={(value: any, name: any) => [
                  typeof value === 'number' ? value.toLocaleString() : String(value),
                  name || "Engagements"
                ]}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

