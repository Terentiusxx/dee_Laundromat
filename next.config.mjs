/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // app/api/[...path]/route.ts forwards to API_INTERNAL_ORIGIN at runtime.
  // A build-time rewrite here overrides that route and bakes deployment hosts
  // into the image, breaking local previews and custom-domain releases.
};

export default nextConfig;
