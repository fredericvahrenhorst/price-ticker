import { Check } from '../server/models/Check.js';
import { Source } from '../server/models/Source.js';
import { berlinDay } from './day.js';
import { assertPublicHttpUrl } from './ssrf.js';
import {
    appLangFromEnv, mailConfigured, mailText, sendMail,
} from './mail.js';
import { getSettings } from './settings.js';

export async function applyCheck(source, product, result) {
    const previous = source.lastPriceCents;
    const ok = result.status === 'ok';
    source.previousPriceCents = previous ?? null;
    if (ok) source.lastPriceCents = result.priceCents;
    source.lastRaw = result.raw || '';
    source.lastCheckedAt = new Date();
    source.lastStatus = ok ? 'ok' : 'error';
    source.lastError = ok ? '' : (result.error || 'network');
    source.lastModeUsed = result.modeUsed || '';
    await source.save();
    await Check.create({
        productId: product._id,
        sourceId: source._id,
        priceCents: ok ? result.priceCents : null,
        raw: source.lastRaw,
        status: ok ? 'ok' : 'error',
        error: source.lastError,
        durationMs: result.durationMs || 0,
        modeUsed: source.lastModeUsed,
        checkedAt: source.lastCheckedAt,
    });

    const sources = await Source.find({ productId: product._id, active: true });
    const priced = sources
        .filter((item) => sameCurrency(item, product) && item.lastStatus === 'ok' && item.lastPriceCents != null)
        .sort((left, right) => left.lastPriceCents - right.lastPriceCents);
    const cheapest = priced[0] || null;
    product.cheapestPriceCents = cheapest ? cheapest.lastPriceCents : null;
    product.cheapestSourceId = cheapest ? cheapest._id : null;
    product.lastCheckedAt = new Date();
    if (!product.imageUrl && result.imageUrl) {
        try {
            await assertPublicHttpUrl(result.imageUrl);
            product.imageUrl = String(result.imageUrl).slice(0, 2000);
        } catch {
            product.imageUrl = product.imageUrl || '';
        }
    }

    const reasons = [];
    const changed = ok && sameCurrency(source, product) && product.notifyOnChange
        && previous != null && previous !== result.priceCents;
    if (changed) reasons.push('change');
    const below = product.targetPriceCents != null && cheapest && cheapest.lastPriceCents <= product.targetPriceCents;
    if (below && !product.alarmLatched) reasons.push('target');
    if (!reasons.length) {
        product.alarmLatched = Boolean(below);
        await product.save();
        return { mailed: false };
    }

    const settings = await getSettings();
    const limit = settings.maxMailsPerProductPerDay;
    const today = berlinDay();
    const count = product.mailDay === today ? product.mailCount : 0;
    const config = mailConfig();
    if (limit <= 0 || count >= limit || !mailConfigured(config)) {
        product.alarmLatched = Boolean(below);
        product.mailDay = today;
        product.mailCount = count;
        await product.save();
        console.log(`[price-alarm] mail skipped for product ${product._id}`);
        return { mailed: false, skipped: true };
    }

    try {
        await sendMail(config, message(product, source, previous, result.priceCents, reasons));
        product.mailDay = today;
        product.mailCount = count + 1;
        product.alarmLatched = Boolean(below);
        console.log(`[price-alarm] mail sent for product ${product._id}`);
    } catch (error) {
        console.error('[price-alarm] mail failed', error.message);
    }
    await product.save();
    return { mailed: product.mailCount === count + 1 };
}

function sameCurrency(source, product) {
    return (source.currency || product.currency || 'EUR') === (product.currency || 'EUR');
}

function mailConfig() {
    return {
        host: process.env.SMTP_HOST || '',
        port: Number(process.env.SMTP_PORT || 587),
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || '',
        from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
        to: process.env.NOTIFICATION_EMAIL || '',
    };
}

function message(product, source, previous, priceCents, reasons) {
    const lang = appLangFromEnv();
    const currency = product.currency || 'EUR';
    const format = (cents) => (cents == null ? '–' : new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'de-DE', {
        style: 'currency',
        currency,
    }).format(cents / 100));
    const reasonText = reasons.map((reason) => mailText(lang, `mail.reason.${reason}`)).join(', ');
    return {
        subject: mailText(lang, 'mail.subject', { name: product.name }),
        text: [
            mailText(lang, 'mail.reasonLine', { reason: reasonText }),
            mailText(lang, 'mail.product', { name: product.name }),
            mailText(lang, 'mail.source', { label: source.label }),
            mailText(lang, 'mail.previous', { price: format(previous) }),
            mailText(lang, 'mail.current', { price: format(priceCents) }),
            mailText(lang, 'mail.target', { price: format(product.targetPriceCents) }),
            source.url,
        ].join('\n'),
    };
}
