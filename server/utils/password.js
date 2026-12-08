import { createHash, timingSafeEqual } from 'node:crypto';

export function passwordsMatch(input, expected) {
    if (!expected) return false;
    const left = createHash('sha256').update(String(input)).digest();
    const right = createHash('sha256').update(String(expected)).digest();
    return timingSafeEqual(left, right);
}

export function adminPassword() {
    const config = useRuntimeConfig();
    return config.adminPassword || process.env.ADMIN_PASSWORD || '';
}
