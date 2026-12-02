import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.90"],
  // jsdom backs DOMPurify on the server; keep it out of the bundle.
  serverExternalPackages: ["jsdom"],
};

export default nextConfig;
