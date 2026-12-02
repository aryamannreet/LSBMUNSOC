import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.90"],
  // jsdom backs isomorphic-dompurify on the server; keep it out of the bundle.
  serverExternalPackages: ["isomorphic-dompurify", "jsdom"],
};

export default nextConfig;
