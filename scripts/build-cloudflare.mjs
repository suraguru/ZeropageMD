import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const rootDir = process.cwd();
const apiDir = path.join(rootDir, 'app', 'api');
const backupDir = path.join(rootDir, '.api-export-backup');
const nextDir = path.join(rootDir, '.next');
const nextBin = path.join(rootDir, 'node_modules', 'next', 'dist', 'bin', 'next');

if (!fs.existsSync(nextBin)) {
    console.error(`[build:cloudflare] Could not find Next.js CLI at ${nextBin}`);
    process.exit(1);
}

if (!process.env.NEXT_PUBLIC_PDF_API_URL) {
    console.warn(
        '[build:cloudflare] Warning: NEXT_PUBLIC_PDF_API_URL is not set. ' +
        'PDF export will call relative /api/pdf, which is not included in the static export.'
    );
}

if (fs.existsSync(backupDir)) {
    console.error(
        `[build:cloudflare] Refusing to continue because ${backupDir} already exists. ` +
        'Inspect it and restore app/api manually if needed.'
    );
    process.exit(1);
}

let movedApi = false;

function restoreApi() {
    if (movedApi && fs.existsSync(backupDir)) {
        fs.renameSync(backupDir, apiDir);
        movedApi = false;
    }
}

const handleSignal = (signal) => {
    restoreApi();
    process.exit(signal === 'SIGINT' ? 130 : 143);
};

process.on('SIGINT', handleSignal);
process.on('SIGTERM', handleSignal);

try {
    if (fs.existsSync(apiDir)) {
        fs.renameSync(apiDir, backupDir);
        movedApi = true;
    }

    // Clear stale server build artifacts (such as .next/types referencing /api/pdf)
    fs.rmSync(nextDir, { recursive: true, force: true });

    const result = spawnSync(process.execPath, [nextBin, 'build'], {
        stdio: 'inherit',
        env: {
            ...process.env,
            STATIC_EXPORT: 'true',
        },
    });

    if (result.error) {
        throw result.error;
    }

    process.exitCode = result.status ?? 1;
} finally {
    process.off('SIGINT', handleSignal);
    process.off('SIGTERM', handleSignal);
    restoreApi();
}
