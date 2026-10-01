/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  reactStrictMode: true,
  transpilePackages: ["@midsite/shared", "@midsite/domain"],
  typedRoutes: true,
  devIndicators: false,
  allowedDevOrigins: [
    "kayu-jokobi.localhost",
    "demo.localhost",
    "belanthea.localhost",
  ],
};

export default nextConfig;
