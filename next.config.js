const nextConfig = {
  reactStrictMode: true,
  env: {
    SITE_URL:
      process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://commit-wrapped.com"),
  },
  images: {
    domains: ["ph-files.imgix.net"],
  },
};

module.exports = nextConfig;
