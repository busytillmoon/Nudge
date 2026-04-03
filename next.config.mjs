import withPWA from "next-pwa";

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    // Enable image optimization for better performance
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "pbs.twimg.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "img.clerk.com",
        pathname: "/**",
      }
    ]
  },
  transpilePackages: ['lucide-react'],
  async redirects() {
    return [
      {
        source: '/competitors-performance',
        destination: '/competitors/performance',
        permanent: true,
      },
      {
        source: '/competitors-performance/:path*',
        destination: '/competitors/performance/:path*',
        permanent: true,
      },
      {
        source: '/common-audience',
        destination: '/competitors/audience',
        permanent: true,
      },
      {
        source: '/common-audience/:path*',
        destination: '/competitors/audience/:path*',
        permanent: true,
      },
      {
        source: '/followers-analytics',
        destination: '/data-room/follower-analytics',
        permanent: true,
      },
      {
        source: '/followers-analytics/:path*',
        destination: '/data-room/follower-analytics/:path*',
        permanent: true,
      },
      {
        source: '/campaigns',
        destination: '/studio/campaigns',
        permanent: true,
      },
      {
        source: '/campaigns/:path*',
        destination: '/studio/campaigns/:path*',
        permanent: true,
      },
      {
        source: '/relationships/crm',
        destination: '/directory',
        permanent: true,
      },
      {
        source: '/relationships/crm/:path*',
        destination: '/directory/:path*',
        permanent: true,
      },
      {
        source: '/quests',
        destination: '/studio/campaigns',
        permanent: true,
      },
      {
        source: '/strategise/target-audience',
        destination: '/saved-by-you',
        permanent: true,
      },
      {
        source: '/strategise/target-audience/:path*',
        destination: '/saved-by-you/:path*',
        permanent: true,
      },
      {
        source: '/strategise/saved-by-you',
        destination: '/saved-by-you',
        permanent: true,
      },
      {
        source: '/strategise/saved-by-you/:path*',
        destination: '/saved-by-you/:path*',
        permanent: true,
      },
      {
        source: '/strategise/competitors',
        destination: '/competitors/performance',
        permanent: true,
      },
      {
        source: '/strategise/competitors/:path*',
        destination: '/competitors/performance/:path*',
        permanent: true,
      },
    ];
  },
  // Optimize production builds
  // Note: swcMinify is deprecated in Next.js 15 - SWC minification is enabled by default
  compress: true,
  // Enable static optimization
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons', '@phosphor-icons/react'],
    // Configure Turbopack for development
    // Note: Production builds use Webpack (default) because next-pwa requires webpack plugin hooks
    // This gives us fast dev experience with Turbopack and reliable PWA builds with Webpack
    turbo: {
      // Resolve aliases if needed (similar to webpack resolve.alias)
      resolveAlias: {
        // Add any custom aliases here if you have them
      },
      // Resolve extensions (defaults are usually fine)
      resolveExtensions: [
        '.mdx',
        '.tsx',
        '.ts',
        '.jsx',
        '.js',
        '.mjs',
        '.json',
      ],
      // Rules for custom loaders/file handling
      rules: {
        // Add custom rules if needed for specific file types
      },
    },
  },
}

export default withPWA({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === "development",
})(nextConfig);
