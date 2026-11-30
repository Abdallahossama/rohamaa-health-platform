/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    domains: ["dummyimage.com", "res.cloudinary.com"],
  },
  output: "standalone",
};

module.exports = nextConfig;
