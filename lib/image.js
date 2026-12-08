import * as cheerio from 'cheerio';

export function imageFromHtml(html, pageUrl) {
    let $;
    try {
        $ = cheerio.load(String(html || ''));
    } catch {
        return '';
    }
    const raw = $('meta[property="og:image"]').attr('content')
        || $('meta[name="og:image"]').attr('content')
        || $('meta[name="twitter:image"]').attr('content')
        || $('meta[property="twitter:image"]').attr('content')
        || '';
    const value = String(raw).trim();
    if (!value) return '';
    try {
        const url = new URL(value, pageUrl);
        if (url.protocol !== 'https:') return '';
        if (url.username || url.password) return '';
        return url.href.slice(0, 2000);
    } catch {
        return '';
    }
}
