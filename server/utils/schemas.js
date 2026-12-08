import { z } from 'zod';

const currency = z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/);
const attributeName = /^[a-zA-Z_:][-a-zA-Z0-9_:]*$/;

function publicHttpUrl(value) {
    try {
        const url = new URL(value);
        return (url.protocol === 'http:' || url.protocol === 'https:') && !url.username && !url.password;
    } catch {
        return false;
    }
}

export const loginSchema = z.object({
    password: z.string().min(1).max(200),
});

export const productSchema = z.object({
    name: z.string().trim().min(1).max(120),
    notes: z.string().trim().max(4000).optional()
        .default(''),
    currency: currency.optional().default('EUR'),
    intervalMinutes: z.coerce.number().int().min(15).max(10080)
        .optional()
        .default(360),
    targetPrice: z.string().trim().max(40).optional()
        .default(''),
    notifyOnChange: z.boolean().optional().default(false),
    active: z.boolean().optional().default(true),
});

export const sourceSchema = z.object({
    label: z.string().trim().min(1).max(80),
    url: z.string().trim().max(2000).refine(publicHttpUrl),
    match: z.enum(['attribute', 'classContains', 'css']),
    selectorKey: z.string().trim().min(1).max(300),
    selectorValue: z.string().trim().max(200).optional()
        .default(''),
    read: z.enum(['text', 'attribute']).optional().default('text'),
    readAttribute: z.string().trim().max(80).optional()
        .default(''),
    mode: z.enum(['auto', 'http', 'browser']).optional().default('auto'),
    intervalMinutes: z.union([
        z.null(),
        z.coerce.number().int().min(15).max(10080),
    ]).optional().default(null),
    currency: z.string().trim().toUpperCase().max(3)
        .optional()
        .default(''),
    active: z.boolean().optional().default(true),
}).superRefine((value, context) => {
    if (value.match === 'attribute') {
        if (!attributeName.test(value.selectorKey) || !value.selectorValue) {
            context.addIssue({ code: 'custom', path: ['selectorKey'] });
        }
    }
    if (value.match === 'classContains' && /["\]\n]/.test(value.selectorKey)) {
        context.addIssue({ code: 'custom', path: ['selectorKey'] });
    }
    if (value.match === 'css' && /[\n\r]/.test(value.selectorKey)) {
        context.addIssue({ code: 'custom', path: ['selectorKey'] });
    }
    if (value.currency && !/^[A-Z]{3}$/.test(value.currency)) {
        context.addIssue({ code: 'custom', path: ['currency'] });
    }
    if (value.read === 'attribute' && !attributeName.test(value.readAttribute)) {
        context.addIssue({ code: 'custom', path: ['readAttribute'] });
    }
});

export const settingsSchema = z.object({
    maxMailsPerProductPerDay: z.coerce.number().int().min(0).max(24),
});
