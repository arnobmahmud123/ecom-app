import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const configDir = path.dirname(fileURLToPath(import.meta.url));
const distDir = process.env.NODE_ENV === "development" ? ".next-dev" : ".next";

const nextConfig: NextConfig = {
  distDir,
  output: "standalone",
  outputFileTracingRoot: configDir,
  experimental: {
    devtoolSegmentExplorer: false,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "placehold.co",
      },
      {
        protocol: "https",
        hostname: "cdn.example-licensed-bd.com",
      },
      {
        protocol: "https",
        hostname: "medex.com.bd",
      },
      {
        protocol: "https",
        hostname: "www.medex.com.bd",
      },
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
      },
      {
        protocol: "https",
        hostname: "commons.wikimedia.org",
      },
      {
        protocol: "https",
        hostname: "www.squarepharma.com.bd",
      },
      {
        protocol: "https",
        hostname: "squarepharma.com.bd",
      },
      {
        protocol: "https",
        hostname: "www.inceptapharma.com",
      },
      {
        protocol: "https",
        hostname: "inceptapharma.com",
      },
      {
        protocol: "https",
        hostname: "www.acmeglobal.com",
      },
      {
        protocol: "https",
        hostname: "acmeglobal.com",
      },
      {
        protocol: "https",
        hostname: "www.skfbd.com",
      },
      {
        protocol: "https",
        hostname: "skfbd.com",
      },
      {
        protocol: "https",
        hostname: "admin.drug-international.com",
      },
      {
        protocol: "https",
        hostname: "www.drug-international.com",
      },
      {
        protocol: "https",
        hostname: "drug-international.com",
      },
      {
        protocol: "https",
        hostname: "renata-ltd.com",
      },
      {
        protocol: "https",
        hostname: "www.renata-ltd.com",
      },
      {
        protocol: "https",
        hostname: "www.beximcopharma.com",
      },
      {
        protocol: "https",
        hostname: "beximcopharma.com",
      },
      {
        protocol: "https",
        hostname: "www.acipharma.net",
      },
      {
        protocol: "https",
        hostname: "acipharma.net",
      },
    ],
  },
};

export default nextConfig;
