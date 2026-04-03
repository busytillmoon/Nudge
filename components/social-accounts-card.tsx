"use client";

import { useUser as useClerkUser } from "@clerk/nextjs";
import { useState } from "react";
import { Check, Link2, Loader2, X } from "@/components/icons";
import { useToast } from "@/hooks/use-toast";
import { XIcon } from "@/public/icons/XIcon";

type SocialProvider = {
  id: string;
  strategy: string;
  label: string;
  icon: React.ReactNode;
  isPrimary?: boolean;
};

const PROVIDERS: SocialProvider[] = [
  {
    id: "x",
    strategy: "oauth_custom_x",
    label: "𝕏 / Twitter",
    icon: <XIcon className="w-4 h-4" />,
    isPrimary: true,
  },
  {
    id: "google",
    strategy: "oauth_google",
    label: "Google",
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
      </svg>
    ),
  },
  {
    id: "facebook",
    strategy: "oauth_facebook",
    label: "Facebook",
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#1877F2">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
  },
  {
    id: "tiktok",
    strategy: "oauth_tiktok",
    label: "TikTok",
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.3 0 .59.04.86.12V9.01a6.27 6.27 0 0 0-.86-.06 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.75a8.18 8.18 0 0 0 4.78 1.53V6.83a4.83 4.83 0 0 1-1.02-.14z" />
      </svg>
    ),
  },
  {
    id: "linkedin_oidc",
    strategy: "oauth_linkedin_oidc",
    label: "LinkedIn",
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#0A66C2">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
  },
  {
    id: "discord",
    strategy: "oauth_discord",
    label: "Discord",
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
      </svg>
    ),
  },
];

export function SocialAccountsCard() {
  const { user } = useClerkUser();
  const { toast } = useToast();
  const [connectingProvider, setConnectingProvider] = useState<string | null>(null);
  const [disconnectingProvider, setDisconnectingProvider] = useState<string | null>(null);

  if (!user) return null;

  const getVerifiedAccount = (providerId: string) => {
    return user.externalAccounts?.find(
      (a) =>
        (a.provider === providerId ||
          (providerId === "x" && (a.provider === "twitter" || a.provider === "custom_x"))) &&
        a.verification?.status === "verified",
    );
  };

  const getUnverifiedAccount = (providerId: string) => {
    return user.externalAccounts?.find(
      (a) =>
        (a.provider === providerId ||
          (providerId === "x" && (a.provider === "twitter" || a.provider === "custom_x"))) &&
        a.verification?.status !== "verified",
    );
  };

  const handleConnect = async (provider: SocialProvider) => {
    try {
      setConnectingProvider(provider.id);

      // Clean up any unverified account for this provider first
      const unverified = getUnverifiedAccount(provider.id);
      if (unverified) {
        try {
          await unverified.destroy();
        } catch {
          // Ignore cleanup errors
        }
      }

      const externalAccount = await user.createExternalAccount({
        strategy: provider.strategy as Parameters<typeof user.createExternalAccount>[0]["strategy"],
        redirectUrl: `${window.location.origin}/sso-callback?redirect_url=${encodeURIComponent(window.location.pathname)}`,
      });

      // Redirect to the OAuth provider to complete verification
      const redirectUrl =
        externalAccount.verification?.externalVerificationRedirectURL;
      if (redirectUrl) {
        window.location.href = redirectUrl.toString();
        return; // Don't reset connectingProvider — page is navigating away
      }
    } catch (error: any) {
      console.error(`Failed to connect ${provider.label}:`, error);
      toast({
        title: "Connection failed",
        description: error?.errors?.[0]?.longMessage || `Failed to connect ${provider.label}. Please try again.`,
        variant: "destructive",
      });
    } finally {
      setConnectingProvider(null);
    }
  };

  const handleDisconnect = async (provider: SocialProvider) => {
    const account = getVerifiedAccount(provider.id);
    if (!account) return;

    try {
      setDisconnectingProvider(provider.id);
      await account.destroy();
      await user.reload();
      toast({
        title: "Account disconnected",
        description: `${provider.label} has been disconnected.`,
      });
    } catch (error: any) {
      console.error(`Failed to disconnect ${provider.label}:`, error);
      toast({
        title: "Disconnect failed",
        description: error?.errors?.[0]?.longMessage || `Failed to disconnect ${provider.label}.`,
        variant: "destructive",
      });
    } finally {
      setDisconnectingProvider(null);
    }
  };

  return (
    <div className="p-3 sm:p-4">
      <div className="flex items-center gap-2 mb-3 sm:mb-4">
        <Link2 className="w-4 h-4 text-tertiary-text" />
        <h3 className="text-sm font-medium text-tertiary-text">
          Linked accounts
        </h3>
      </div>

      <div className="space-y-0">
        {PROVIDERS.map((provider, idx) => {
          const connected = getVerifiedAccount(provider.id);
          const isConnecting = connectingProvider === provider.id;
          const isDisconnecting = disconnectingProvider === provider.id;

          return (
            <div key={provider.id}>
              <div className="flex items-center justify-between py-2.5 sm:py-3">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                  <div className="flex-shrink-0 text-secondary-text">
                    {provider.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className={`text-xs sm:text-sm truncate ${connected ? "text-green" : "text-primary-text"}`}>
                      {provider.label}
                    </span>
                    {connected?.username && (
                      <span className="text-xs text-tertiary-text ml-1.5">
                        @{connected.username}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex-shrink-0 ml-2">
                  {connected ? (
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-green flex items-center justify-center">
                        <Check className="w-3 h-3 text-white" />
                      </div>
                      {!provider.isPrimary && (
                        <button
                          onClick={() => handleDisconnect(provider)}
                          disabled={isDisconnecting}
                          className="text-tertiary-text hover:text-red transition-colors p-0.5"
                          title={`Disconnect ${provider.label}`}
                        >
                          {isDisconnecting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <X className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={() => handleConnect(provider)}
                      disabled={isConnecting}
                      className="text-xs font-medium text-red hover:text-red/80 transition-colors px-2 py-1 rounded-md border border-red/20 hover:border-red/40"
                    >
                      {isConnecting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        "Connect"
                      )}
                    </button>
                  )}
                </div>
              </div>

              {idx < PROVIDERS.length - 1 && (
                <div className="h-px bg-subtle-border" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
