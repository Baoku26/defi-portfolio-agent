import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  webpack: (config) => {
    // Silence missing optional peer deps from @metamask/sdk (React Native)
    // and WalletConnect (pino-pretty). Neither is used in the browser build.
    config.resolve.alias = {
      ...config.resolve.alias,
      '@react-native-async-storage/async-storage': false,
      'pino-pretty': false,
    }

    // Suppress viem/ox dynamic require warning — internal to the library, not our code
    config.ignoreWarnings = [
      ...(config.ignoreWarnings ?? []),
      { module: /ox\/_esm\/tempo/ },
    ]

    return config
  },
};

export default nextConfig;
