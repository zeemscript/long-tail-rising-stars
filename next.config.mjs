/** @type {import('next').NextConfig} */
const nextConfig = {
  // Fully static: the daily data job writes public/data/*.json, then the site is rebuilt.
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};
export default nextConfig;
