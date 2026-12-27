/** @type {import('next').NextConfig} */
const isStaticExport = process.env.STATIC_EXPORT === 'true';

const nextConfig = {
    experimental: {
        serverComponentsExternalPackages: ['@sparticuz/chromium', 'puppeteer-core'],
    },
    ...(isStaticExport
        ? {
            output: 'export',
            images: {
                unoptimized: true,
            },
        }
        : {}),
};

export default nextConfig;
