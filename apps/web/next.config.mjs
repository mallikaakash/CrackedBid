/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    // GitHub avatars for hacker cards
    remotePatterns: [{ protocol: "https", hostname: "avatars.githubusercontent.com" }],
  },
  webpack: (config, { webpack }) => {
    // RainbowKit -> @coinbase/cdp-sdk references optional payment modules we
    // never use (@x402/evm) and some node-only deps. Ignore/stub them so the
    // client bundle builds.
    config.plugins.push(
      new webpack.IgnorePlugin({ resourceRegExp: /^@x402\// })
    );
    config.externals.push("pino-pretty", "lokijs", "encoding");
    config.resolve.fallback = { ...config.resolve.fallback, fs: false, net: false, tls: false };
    return config;
  },
};

export default nextConfig;
