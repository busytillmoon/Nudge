"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useXdmStatus } from "../api";
import { DmStatusBadge } from "./DmStatusBadge";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useUser } from "@/lib/auth/context/user-context";
import { Loader2, Plus } from "@/components/icons";

const API_BASE_URL = process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "";

type ConnectDmButtonProps = {
  showConnectAnother?: boolean;
  showStatusBadge?: boolean;
  connectLabel?: string;
  reconnectLabel?: string;
  connectedButtonLabel?: string;
  size?: ButtonProps["size"];
  statusOverride?: {
    dm_connected?: boolean;
    needs_reconnect?: boolean;
  };
};

export function ConnectDmButton({
  showConnectAnother = true,
  showStatusBadge = true,
  connectLabel = "Connect 𝕏 for DMs",
  reconnectLabel = "Reconnect 𝕏 for DMs",
  connectedButtonLabel,
  size = "default",
  statusOverride,
}: ConnectDmButtonProps) {
  const { data: status, isLoading, isFetching } = useXdmStatus();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useUser();
  const [isConnecting, setIsConnecting] = useState(false);
  // Track whether we're waiting for the status refetch after popup closed
  const [isVerifying, setIsVerifying] = useState(false);
  const prevConnectedRef = useRef(status?.dm_connected);
  const prevNeedsReconnectRef = useRef(status?.needs_reconnect);
  const effectiveDmConnected = statusOverride?.dm_connected ?? status?.dm_connected ?? false;
  const effectiveNeedsReconnect =
    statusOverride?.needs_reconnect ?? status?.needs_reconnect ?? false;

  // After a connection attempt, watch for the refetch result to show toast
  useEffect(() => {
    if (!isVerifying || isFetching) return;

    const wasConnected = prevConnectedRef.current;
    const nowConnected = status?.dm_connected;
    const wasNeedsReconnect = prevNeedsReconnectRef.current;
    const nowNeedsReconnect = status?.needs_reconnect;

    if (wasNeedsReconnect && !nowNeedsReconnect) {
      toast({
        title: "Reconnected",
        description: "\uD835\uDD4F DM access has been renewed successfully.",
      });
    } else if (!wasConnected && nowConnected) {
      toast({
        title: "Connected",
        description: "\uD835\uDD4F DM access has been connected successfully.",
      });
    } else if (!wasConnected && !nowConnected) {
      toast({
        title: "Connection failed",
        description: "Could not verify \uD835\uDD4F DM connection. Please try again.",
        variant: "destructive",
      });
    }

    setIsVerifying(false);
    prevConnectedRef.current = nowConnected;
    prevNeedsReconnectRef.current = nowNeedsReconnect;
  }, [isVerifying, isFetching, status?.dm_connected, status?.needs_reconnect, toast]);

  // Keep ref in sync when status changes outside of connection flow
  useEffect(() => {
    if (!isVerifying) {
      prevConnectedRef.current = status?.dm_connected;
      prevNeedsReconnectRef.current = status?.needs_reconnect;
    }
  }, [status?.dm_connected, status?.needs_reconnect, isVerifying]);

  const handleConnect = useCallback(() => {
    const ownerHandle = user?.x_handle;
    if (!ownerHandle) {
      toast({
        title: "Not ready",
        description: "Your account handle isn't loaded yet. Please wait and try again.",
        variant: "destructive",
      });
      return;
    }

    setIsConnecting(true);
    prevConnectedRef.current = status?.dm_connected;
    prevNeedsReconnectRef.current = status?.needs_reconnect;

    const loginUrl = `${API_BASE_URL}/auth/twitter/dm-login?owner=${encodeURIComponent(ownerHandle)}`;

    const popup = window.open(
      loginUrl,
      "twitter-dm-auth",
      "width=600,height=700"
    );

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === "TWITTER_DM_AUTH_SUCCESS") {
        toast({
          title: prevNeedsReconnectRef.current ? "Reconnected" : "Connected",
          description: prevNeedsReconnectRef.current
            ? "\uD835\uDD4F DM access has been renewed successfully."
            : "\uD835\uDD4F DM access has been connected successfully.",
        });
        queryClient.invalidateQueries({ queryKey: ["xdm", "status"] });
        setIsConnecting(false);
      }
      if (event.data?.type === "TWITTER_DM_AUTH_ERROR") {
        toast({
          title: "Connection failed",
          description: event.data.data?.error || "Failed to connect \uD835\uDD4F DM access.",
          variant: "destructive",
        });
        setIsConnecting(false);
      }
      window.removeEventListener("message", handleMessage);
    };

    window.addEventListener("message", handleMessage);

    // Handle popup being closed — always refetch status as a fallback,
    // because the postMessage may arrive after the popup is already closed.
    const checkClosed = setInterval(() => {
      if (popup?.closed) {
        clearInterval(checkClosed);
        setIsConnecting(false);
        setIsVerifying(true);
        window.removeEventListener("message", handleMessage);
        queryClient.invalidateQueries({ queryKey: ["xdm", "status"] });
      }
    }, 1000);
  }, [toast, queryClient, user?.x_handle, status?.dm_connected, status?.needs_reconnect]);

  // Handle mobile redirect (query params)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("dm_connected") === "true") {
      toast({
        title: "Connected",
        description: `\uD835\uDD4F DM access connected for @${params.get("username") || "your account"}.`,
      });
      queryClient.invalidateQueries({ queryKey: ["xdm", "status"] });
      // Clean up URL params
      const url = new URL(window.location.href);
      url.searchParams.delete("dm_connected");
      url.searchParams.delete("username");
      window.history.replaceState({}, "", url.toString());
    }
  }, [toast, queryClient]);

  const showLoader = isLoading || isVerifying;

  if (showLoader) {
    return (
      <div className="flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        <span className="text-sm text-muted-foreground">
          {isVerifying ? "Verifying connection..." : "Checking connection..."}
        </span>
      </div>
    );
  }

  if (effectiveDmConnected) {
    if (!showStatusBadge) {
      const connectedLabel =
        effectiveNeedsReconnect
          ? reconnectLabel
          : connectedButtonLabel || (showConnectAnother ? "Connect Another" : "Reconnect");

      if (!connectedLabel) {
        return null;
      }

      return (
        <Button
          variant="secondary"
          onClick={handleConnect}
          disabled={isConnecting}
          size={size}
          className="gap-2"
        >
          {isConnecting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : !effectiveNeedsReconnect ? (
            <Plus className="h-4 w-4" />
          ) : null}
          {connectedLabel}
        </Button>
      );
    }

    return (
      <div className="flex items-center gap-3">
        <DmStatusBadge status={status} />
        {showConnectAnother && (
          <Button
            variant="secondary"
            onClick={handleConnect}
            disabled={isConnecting}
            size={size}
            className="gap-1.5"
          >
            {isConnecting ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Plus className="h-3 w-3" />
            )}
            {effectiveNeedsReconnect ? "Reconnect" : "Connect Another"}
          </Button>
        )}
      </div>
    );
  }

  return (
    <Button
      onClick={handleConnect}
      disabled={isConnecting}
      variant="primary"
      size={size}
      className="gap-2"
    >
      {isConnecting && <Loader2 className="h-4 w-4 animate-spin" />}
      {effectiveNeedsReconnect ? reconnectLabel : connectLabel}
    </Button>
  );
}
