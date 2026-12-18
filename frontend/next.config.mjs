/** @type {import('next').NextConfig} */
const nextConfig = {
  // `npm run build` writes plain HTML/JS/CSS to ./out, ready to upload to cPanel's public_html.
  output: 'export',
  // /dashboard/ -> dashboard/index.html, so Apache serves every page without rewrite rules.
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
