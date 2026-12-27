/** @type {import('next').NextConfig} */
const nextConfig = {
    experimental: {
        serverComponentsExternalPackages: ['@sparticuz/chromium', 'puppeteer-core'],
    },
    output: 'export',
    images: {
        unoptimized: true,
    }
};

export default nextConfig;
