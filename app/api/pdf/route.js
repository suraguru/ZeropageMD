import { NextResponse } from 'next/server';
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import fs from 'fs';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function getCorsHeaders(req) {
    const allowedOriginsEnv = (process.env.ALLOWED_ORIGINS || '').trim();
    const requestOrigin = req.headers.get('origin');

    const headers = {
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Expose-Headers': 'Content-Disposition',
        'Access-Control-Max-Age': '86400',
    };

    if (!allowedOriginsEnv) {
        headers['Access-Control-Allow-Origin'] = '*';
        return { headers, allowed: true };
    }

    const allowedOrigins = allowedOriginsEnv
        .split(',')
        .map(origin => origin.trim().replace(/\/+$/, ''))
        .filter(Boolean);

    if (allowedOrigins.includes('*')) {
        headers['Access-Control-Allow-Origin'] = '*';
        return { headers, allowed: true };
    }

    const normalizedOrigin = requestOrigin?.replace(/\/+$/, '');
    if (normalizedOrigin && allowedOrigins.includes(normalizedOrigin)) {
        headers['Access-Control-Allow-Origin'] = normalizedOrigin;
        headers['Vary'] = 'Origin';
        return { headers, allowed: true };
    }

    // Allow non-browser or same-origin requests without an Origin header
    if (!requestOrigin) {
        return { headers, allowed: true };
    }

    headers['Vary'] = 'Origin';
    return { headers, allowed: false };
}

export async function OPTIONS(req) {
    const { headers, allowed } = getCorsHeaders(req);
    return new NextResponse(null, {
        status: allowed ? 204 : 403,
        headers,
    });
}

async function getBrowser() {
    const isVercel = process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_VERSION;

    if (isVercel) {
        chromium.setGraphicsMode = false;
        const defaultViewport = {
            deviceScaleFactor: 1,
            hasTouch: false,
            height: 1080,
            isLandscape: true,
            isMobile: false,
            width: 1920,
        };
        return puppeteer.launch({
            args: await puppeteer.defaultArgs({ args: chromium.args, headless: 'shell' }),
            defaultViewport,
            executablePath: await chromium.executablePath(),
            headless: 'shell',
        });
    }

    // Local development: find Chrome or Edge on Windows, Mac, or Linux
    const possiblePaths = [
        process.env.CHROME_PATH,
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser'
    ].filter(Boolean);

    const executablePath = possiblePaths.find(p => fs.existsSync(p));

    return puppeteer.launch({
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
        executablePath: executablePath || undefined,
        headless: true,
    });
}

export async function POST(req) {
    const { headers: corsHeaders, allowed } = getCorsHeaders(req);
    if (!allowed) {
        return new NextResponse('Origin not allowed', { status: 403, headers: corsHeaders });
    }

    let browser;
    try {
        const body = await req.json();
        const { html, css, themeConfig } = body;

        if (!html) {
            return new NextResponse('HTML content is required', { status: 400, headers: corsHeaders });
        }

        const isCustomTheme = themeConfig?.theme === 'custom';

        // We wrap the incoming HTML/CSS with standard dependencies (KaTeX, Highlight.js, fonts)
        // to ensure it renders identically to the frontend.
        const fullHtml = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <link href="https://cdn.jsdelivr.net/npm/katex@0.16.27/dist/katex.min.css" rel="stylesheet">
                <link href="https://cdn.jsdelivr.net/npm/highlight.js@11.11.1/styles/github-dark.css" rel="stylesheet">
                <link rel="preconnect" href="https://fonts.googleapis.com">
                <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
                <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700;800&family=Courier+Prime:ital,wght@0,400;0,700;1,400;1,700&display=swap" rel="stylesheet">
                
                <style>
                    /* Base reset to match browser (zero-specificity so Custom CSS overrides cleanly) */
                    :where(body) { margin: 0; padding: 0; background-color: ${themeConfig?.darkModePdf ? '#1e1e1e' : '#ffffff'}; }

                    ${isCustomTheme ? `
                    /* Fallback layout only — any Custom CSS rule overrides these */
                    :where(.preview-content) {
                        box-sizing: border-box;
                        width: 100%;
                        padding: 20mm;
                        min-height: auto;
                    }
                    ` : ''}
                    
                    /* The injected CSS from the frontend */
                    ${css}

                    ${isCustomTheme ? '' : `
                    /* Important overrides for Puppeteer PDF */
                    .preview-content {
                        width: 100% !important; /* Let the A4 format dictate the width */
                        padding: 0 20mm !important; /* Hardcode the horizontal padding */
                        min-height: auto !important; /* Do not force height in PDF */
                    }
                    `}
                </style>
            </head>
            <body>
                <div class="preview-content">
                    ${html}
                </div>
            </body>
            </html>
        `;

        // Launch puppeteer
        browser = await getBrowser();
        const page = await browser.newPage();

        // Load the HTML content
        // waitUntil: 'networkidle0' ensures fonts and stylesheets are fully loaded before rendering
        await page.setContent(fullHtml, { waitUntil: 'networkidle0' });

        // Generate PDF (in Custom CSS mode, let user @page margins / .preview-content padding control layout)
        const pdfBuffer = await page.pdf({
            format: 'A4',
            printBackground: true,
            ...(isCustomTheme
                ? {}
                : {
                    margin: {
                        top: '20mm',
                        bottom: '20mm',
                        left: '0',
                        right: '0'
                    }
                }),
        });

        return new NextResponse(pdfBuffer, {
            status: 200,
            headers: {
                ...corsHeaders,
                'Content-Type': 'application/pdf',
                'Content-Disposition': 'attachment; filename="zeropage.pdf"'
            }
        });

    } catch (error) {
        console.error('Error generating PDF:', error);
        return new NextResponse('Error generating PDF', { status: 500, headers: corsHeaders });
    } finally {
        if (browser) {
            await browser.close().catch(() => { });
        }
    }
}
