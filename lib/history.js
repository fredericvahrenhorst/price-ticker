import { berlinDay } from './day.js';

export function intradayPoints(checks, now = new Date()) {
    const day = berlinDay(now);
    return checks
        .filter((check) => check.priceCents != null && (!check.status || check.status === 'ok'))
        .filter((check) => berlinDay(new Date(check.checkedAt)) === day)
        .map((check) => ({
            sourceId: String(check.sourceId),
            at: new Date(check.checkedAt).toISOString(),
            priceCents: check.priceCents,
        }))
        .sort((left, right) => left.at.localeCompare(right.at) || left.sourceId.localeCompare(right.sourceId));
}

export function cheapestOverTime(points) {
    const latest = new Map();
    const line = [];
    const sorted = [...points].sort((left, right) => left.at.localeCompare(right.at));
    for (const point of sorted) {
        latest.set(point.sourceId, point.priceCents);
        const priceCents = Math.min(...latest.values());
        const previous = line[line.length - 1];
        if (!previous || previous.priceCents !== priceCents) {
            line.push({ sourceId: 'cheapest', at: point.at, priceCents });
        }
    }
    return line;
}

export function dailyMinPoints(checks) {
    const best = new Map();
    for (const check of checks) {
        const priced = check.priceCents != null && (!check.status || check.status === 'ok');
        if (priced) {
            const at = berlinDay(new Date(check.checkedAt));
            const sourceId = String(check.sourceId);
            const key = `${sourceId}|${at}`;
            const current = best.get(key);
            if (!current || check.priceCents < current.priceCents) {
                best.set(key, { sourceId, at, priceCents: check.priceCents });
            }
        }
    }
    return [...best.values()].sort((left, right) => (
        left.at.localeCompare(right.at) || left.sourceId.localeCompare(right.sourceId)
    ));
}

export function cheapestByDay(points) {
    const best = new Map();
    for (const point of points) {
        const current = best.get(point.at);
        if (!current || point.priceCents < current.priceCents) best.set(point.at, point);
    }
    return [...best.values()].sort((left, right) => left.at.localeCompare(right.at));
}
