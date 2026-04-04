import AppLayout from "@/components/AppLayout";
import PrivyProvider from "@/components/PrivyProvider";
import { Toaster } from "@/components/ui/toaster";
import { SignupProvider } from "@/contexts/CreatorSignupContext";
import { HeaderProvider } from "@/contexts/HeaderContext";
import { ReferralHandler } from "@/features/user/referral/components/handler";
import { JobsProvider } from "@/contexts/JobContext";
import { WalletDialogProvider } from "@/contexts/WalletDialogContext";
import { MobileSidebarProvider } from "@/contexts/MobileSidebarContext";
import { SidebarNestedViewProvider } from "@/contexts/SidebarNestedViewContext";
import { ChatSessionsProvider } from "@/contexts/ChatSessionsContext";
import { ThemeProvider } from "@/components/theme-provider";
import { ClerkProvider } from "@clerk/nextjs";
import { ClerkAuthProvider } from "@/lib/auth/context/auth-context";
import { UserProvider } from "@/lib/auth/context/user-context";
import type { Metadata, Viewport } from "next";
import type React from "react";
import { Suspense } from "react";
import "./globals.css";
import { AppQueryClientProvider } from "@/lib/react-query";
import { APP_URL } from "@/lib/constants";
// import GridBackground from "@/components/GridBackground";

export const dynamic = "force-dynamic";

const themeInitScript = `
  (function() {
    var html = document.documentElement;
    var themeColorMeta = document.querySelector('meta[name="theme-color"]');

    try {
      var savedTheme = localStorage.getItem("theme");
      var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      var resolvedTheme =
        savedTheme === "light" || savedTheme === "dark"
          ? savedTheme
          : prefersDark
            ? "dark"
            : "light";

      html.classList.toggle("dark", resolvedTheme === "dark");
      html.style.colorScheme = resolvedTheme;
      if (themeColorMeta) {
        themeColorMeta.setAttribute(
          "content",
          resolvedTheme === "dark" ? "#111214" : "#f5f5f5"
        );
      }
    } catch (error) {
      html.classList.toggle("dark", true);
      html.style.colorScheme = "dark";
      if (themeColorMeta) themeColorMeta.setAttribute("content", "#111214");
    }
  })();
`;

const description =
  "Dopamyn is the AI engine for creators and Web3 brands — track your content, measure impact, and launch automated on-chain reward campaigns. Build community, boost engagement, and grow with real-time insights.";

export const metadata: Metadata = {
  title: {
    default: "Dopamyn | AI Marketing Engine for Web3 Creators & Brands",
    template: "%s",
  },
  description,
  keywords: [
    "Dopamyn",
    "Dope",
    "Web3",
    "KOL",
    "Influencer Marketing",
    "Crypto",
    "Blockchain",
    "Decentralized",
    "AI",
    "Campaign Management",
    "Mindshare",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: APP_URL,
    title: "Dopamyn | AI Marketing Engine for Web3 Creators & Brands",
    description,
    siteName: "Dopamyn",
    images: [
      {
        url: `${APP_URL}/api/og`,
        width: 1200,
        height: 630,
        alt: "Dopamyn",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Dopamyn | AI Marketing Engine for Web3 Creators & Brands",
    description,
    creator: "@dopamyn_fun",
    site: "@dopamyn_fun",
    images: [`${APP_URL}/api/og`],
  },
  generator: "Next.js",
  applicationName: "Dopamyn",
  referrer: "origin-when-cross-origin",
  authors: [{ name: "Dopamyn" }],
  creator: "Dopamyn",
  publisher: "Dopamyn",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(APP_URL),
  icons: {
    icon: [
      {
        sizes: "192x192",
        url: "/icons/icon-192.png",
      },
      {
        sizes: "512x512",
        url: "/icons/icon-512.png",
      },
    ],
    shortcut: "/favicon.ico",
    apple: [
      {
        sizes: "120x120",
        url: "/icons/icon-120.png",
      },
      {
        sizes: "180x180",
        url: "/icons/icon-180.png",
      },
      {
        sizes: "192x192",
        url: "/icons/icon-192.png",
      },
      {
        sizes: "512x512",
        url: "/icons/icon-512.png",
      },
    ],
    other: [
      {
        url: "/favicon.ico",
        rel: "icon",
        sizes: "any",
        type: "image/x-icon",
      },
      {
        url: "/favicon-dope.svg",
        rel: "icon",
        sizes: "any",
        type: "image/svg+xml",
        media: "(min-width: 768px)",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black",
    title: "Dopamyn",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

{
  /* Viewport for responsive design */
}
export const viewport: Viewport = {
  /* Required for PWA theme */
  themeColor: "#000000",
  colorScheme: "light dark",
  initialScale: 1,
  maximumScale: 1,
  minimumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  width: "device-width",
  height: "device-height",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const domain = APP_URL;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta
          name="keywords"
          content="Dopamyn, Dope, Web3, KOL, Influencer Marketing, Crypto, Blockchain, Decentralized, AI, Campaign Management, Mindshare"
        />
        <meta name="author" content="Dopamyn" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* Web App Manifest - using crossOrigin to handle 401 auth issues */}
        <link
          rel="manifest"
          href="/manifest.json"
          crossOrigin="use-credentials"
        />
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        <link rel="preconnect" href="https://www.google-analytics.com" />
        <link rel="preconnect" href="https://explorer-api.walletconnect.com" />
        <link rel="preconnect" href="https://auth.privy.io" />
        <link rel="preconnect" href="https://oauth.telegram.org" />
        {/* Fonts loaded via @font-face in globals.css */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon-dope.svg" type="image/svg+xml" />

        {/* Structured Data - Organization Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "Dopamyn",
              url: domain,
              logo: `${domain}/brand/dopamyn-wordmark-light.svg`,
              description:
                "Dopamyn is the AI engine for creators and Web3 brands — track your content, measure impact, and launch automated on-chain reward campaigns. Build community, boost engagement, and grow with real-time insights.",
              sameAs: [
                "https://x.com/dopamyn_fun",
                "https://www.youtube.com/@dopamynfun",
                "https://devfolio.co/projects/dopamynfun-085b",
              ],
              contactPoint: {
                "@type": "ContactPoint",
                contactType: "Customer Service",
                email: "contact@dopamyn.fun",
                availableLanguage: "English",
              },
              email: "contact@dopamyn.fun",
            }),
          }}
        />

        {/* Structured Data - WebSite Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "Dopamyn",
              url: domain,
              description:
                "Dopamyn is the AI engine for creators and Web3 brands — track your content, measure impact, and launch automated on-chain reward campaigns. Build community, boost engagement, and grow with real-time insights.",
              publisher: {
                "@type": "Organization",
                name: "Dopamyn",
                logo: {
                  "@type": "ImageObject",
                  url: `${domain}/brand/dopamyn-wordmark-light.svg`,
                },
              },
              potentialAction: {
                "@type": "SearchAction",
                target: {
                  "@type": "EntryPoint",
                  urlTemplate: `${domain}/inactive-kols?search={search_term_string}`,
                },
                "query-input": "required name=search_term_string",
              },
            }),
          }}
        />

        <script
          dangerouslySetInnerHTML={{
            __html: themeInitScript,
          }}
        />

        <script
          defer
          src="https://www.googletagmanager.com/gtag/js?id=G-396XS5TT96"
        ></script>
        <script
          defer
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-396XS5TT96');
            `,
          }}
        />

      </head>
      <body
        className="font-body"
        suppressHydrationWarning
      >
        <AppQueryClientProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <ClerkProvider>
              <ClerkAuthProvider>
                <UserProvider>
                  <HeaderProvider>
                    <MobileSidebarProvider>
                      <SidebarNestedViewProvider>
                        <WalletDialogProvider>
                          <PrivyProvider>
                              <JobsProvider>
                                <SignupProvider>
                                  <ChatSessionsProvider>
                                    <Suspense fallback={null}>
                                      <ReferralHandler />
                                      <AppLayout>{children}</AppLayout>
                                    </Suspense>
                                    <Toaster />
                                  </ChatSessionsProvider>
                                </SignupProvider>
                              </JobsProvider>
                            </PrivyProvider>
                        </WalletDialogProvider>
                      </SidebarNestedViewProvider>
                    </MobileSidebarProvider>
                  </HeaderProvider>
                </UserProvider>
              </ClerkAuthProvider>
              {/* Clerk CAPTCHA placeholder — must be globally available for sign-up transfer during OAuth callback */}
              <div id="clerk-captcha" />
            </ClerkProvider>
          </ThemeProvider>
        </AppQueryClientProvider>
      </body>
    </html>
  );
}
