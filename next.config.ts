import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
};

export default function configure(phase: string): NextConfig {
  if (phase !== PHASE_DEVELOPMENT_SERVER) return nextConfig;

  return {
    ...nextConfig,
    devIndicators: false,
    webpack(config, { isServer }) {
      if (isServer) return config;

      // Some preview caches reuse development assets by path across edits.
      const withContentHash = (filename: string) => filename.replace("[name]", "[name]-[contenthash:12]");
      config.output.filename = withContentHash(config.output.filename);
      config.output.chunkFilename = withContentHash(config.output.chunkFilename);

      for (const plugin of config.plugins) {
        if (plugin?.constructor?.name === "NextMiniCssExtractPlugin") {
          plugin.options.filename = withContentHash(plugin.options.filename);
          plugin.options.chunkFilename = withContentHash(plugin.options.chunkFilename);
        }
      }

      return config;
    },
  };
}
