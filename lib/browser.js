import { chromium } from 'playwright';

let browserPromise = null;

export async function withPage(run, options = {}) {
    const headless = options.headless !== false;
    const browser = headless ? await openBrowser() : await launchChrome(false);
    const context = await browser.newContext({
        viewport: { width: 1366, height: 768 },
        locale: 'de-DE',
    });
    const page = await context.newPage();
    page.setDefaultNavigationTimeout(30_000);
    try {
        return await run(page);
    } finally {
        await context.close().catch(() => {});
        if (!headless) await browser.close().catch(() => {});
    }
}

export async function closeBrowser() {
    const pending = browserPromise;
    browserPromise = null;
    if (!pending) return;
    const browser = await pending.catch(() => null);
    if (browser) await browser.close().catch(() => {});
}

async function openBrowser() {
    if (!browserPromise) {
        browserPromise = launchChrome(true).catch((error) => {
            browserPromise = null;
            throw error;
        });
    }
    return browserPromise;
}

function launchChrome(headless) {
    return chromium.launch({
        channel: 'chrome',
        headless,
        args: ['--disable-dev-shm-usage', '--no-sandbox'],
    });
}
