import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';

function localeFile(name) {
    const besideLib = join(dirname(fileURLToPath(import.meta.url)), '../locales', name);
    const fromCwd = join(process.cwd(), 'locales', name);
    const path = existsSync(besideLib) ? besideLib : fromCwd;
    return JSON.parse(readFileSync(path, 'utf8'));
}

const catalogs = {
    de: localeFile('de.json'),
    en: localeFile('en.json'),
};

export function mailConfigFrom(env = process.env, config = {}) {
    return {
        host: config.smtpHost || env.SMTP_HOST || '',
        port: Number(config.smtpPort || env.SMTP_PORT || 587),
        user: config.smtpUser || env.SMTP_USER || '',
        pass: config.smtpPass || env.SMTP_PASS || '',
        from: config.smtpFrom || env.SMTP_FROM || env.SMTP_USER || '',
        to: config.notificationEmail || env.NOTIFICATION_EMAIL || '',
    };
}

export function mailConfigured(config) {
    return Boolean(config.host && config.to && config.from);
}

export async function sendMail(config, { subject, text }) {
    if (!mailConfigured(config)) return false;
    const transport = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.port === 465,
        auth: config.user ? { user: config.user, pass: config.pass } : undefined,
    });
    await transport.sendMail({
        from: config.from,
        to: config.to,
        subject,
        text,
    });
    return true;
}

export function mailText(lang, key, params = {}) {
    const parts = key.split('.');
    let node = catalogs[lang === 'en' ? 'en' : 'de'];
    for (const part of parts) node = node?.[part];
    const text = typeof node === 'string' ? node : key;
    return text.replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? ''));
}

export function appLangFromEnv(env = process.env) {
    return env.NUXT_PUBLIC_LANG === 'en' ? 'en' : 'de';
}
