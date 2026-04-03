"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AmbassadorsData } from "../../types";
import { formatNumber } from "@/lib/utils";
import { Users, CheckCircle2, UserPlus } from "@/components/icons";
import Image from "next/image";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface AmbassadorsSectionProps {
  ambassadors: AmbassadorsData;
}

export function AmbassadorsSection({ ambassadors }: AmbassadorsSectionProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-primary-text">Ambassadors</h3>
      
      <Tabs defaultValue="current" className="w-full">
        <TabsList className="bg-secondary-bg border border-neutral-border">
          <TabsTrigger value="current" className="data-[state=active]:bg-primary-bg">
            Current Paid ({ambassadors.current.length})
          </TabsTrigger>
          <TabsTrigger value="potential" className="data-[state=active]:bg-primary-bg">
            Potential ({ambassadors.potential.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="current" className="mt-4">
          {ambassadors.current.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ambassadors.current.map((ambassador, index) => (
                <Card
                  key={ambassador.handle}
                  className="bg-secondary-bg border-neutral-border hover:scale-[1.02] transition-all duration-200 animate-scale-in"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="relative w-12 h-12 rounded-full overflow-hidden bg-secondary-bg">
                          <Image
                            src={ambassador.profile_image_url}
                            alt={ambassador.name}
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-primary-text">
                            {ambassador.name}
                          </div>
                          <div className="text-xs text-secondary-text">
                            @{ambassador.handle}
                          </div>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={`${
                          ambassador.status === "active"
                            ? "border-green text-green bg-green-bg animate-pulse"
                            : "border-neutral-border"
                        }`}
                      >
                        {ambassador.status === "active" ? (
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                        ) : null}
                        {ambassador.status}
                      </Badge>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-secondary-text">Followers</span>
                        <span className="text-primary-text font-medium">
                          {formatNumber(ambassador.followers_count)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-secondary-text">Engagement</span>
                        <span className="text-primary-text font-medium">
                          {ambassador.engagement_score.toFixed(1)}
                        </span>
                      </div>
                      {ambassador.reward_earned && (
                        <div className="flex justify-between">
                          <span className="text-secondary-text">Reward Earned</span>
                          <span className="text-green font-medium">
                            {ambassador.reward_earned}
                          </span>
                        </div>
                      )}
                    </div>

                    <Button
                      variant="outline"
                      
                      className="w-full hover:scale-105 transition-transform"
                    >
                      Manage
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-secondary-text">
              <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No current ambassadors</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="potential" className="mt-4">
          {ambassadors.potential.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ambassadors.potential.map((ambassador, index) => (
                <Card
                  key={ambassador.handle}
                  className="bg-secondary-bg border-neutral-border hover:scale-[1.02] transition-all duration-200 animate-scale-in"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="relative w-12 h-12 rounded-full overflow-hidden bg-secondary-bg">
                        <Image
                          src={ambassador.profile_image_url}
                          alt={ambassador.name}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-primary-text">
                          {ambassador.name}
                        </div>
                        <div className="text-xs text-secondary-text">
                          @{ambassador.handle}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-secondary-text">Followers</span>
                        <span className="text-primary-text font-medium">
                          {formatNumber(ambassador.followers_count)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-secondary-text">Engagement</span>
                        <span className="text-primary-text font-medium">
                          {ambassador.engagement_score.toFixed(1)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-secondary-text">Mindshare</span>
                        <span className="text-primary-text font-medium">
                          {ambassador.mindshare_percent?.toFixed(2)}%
                        </span>
                      </div>
                      {ambassador.match_score && (
                        <div className="flex justify-between">
                          <span className="text-secondary-text">Match Score</span>
                          <span className="text-green font-medium">
                            {ambassador.match_score}%
                          </span>
                        </div>
                      )}
                    </div>

                    <Button
                      variant="primary"
                      
                      className="w-full hover:scale-105 transition-transform"
                    >
                      <UserPlus className="w-4 h-4 mr-2" />
                      Invite
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-secondary-text">
              <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No potential ambassadors found</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

