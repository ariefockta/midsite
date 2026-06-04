/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  reactStrictMode: true,
  transpilePackages: ["@midsite/shared", "@midsite/domain"],
};

export default nextConfig;
