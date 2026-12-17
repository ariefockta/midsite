/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  reactStrictMode: true,
  transpilePackages: ["@midsite/shared", "@midsite/domain", "@midsite/storage", "@midsite/database"],
  typedRoutes: true,
  serverActions: {
    bodySizeLimit: "10mb",
  },
};

export default nextConfig;
