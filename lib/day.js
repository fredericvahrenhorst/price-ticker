const BERLIN = 'Europe/Berlin';

export function berlinDay(date = new Date()) {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: BERLIN,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(date);
}

export function berlinMidnight(date = new Date()) {
    const day = berlinDay(date);
    const utcMidnight = new Date(`${day}T00:00:00Z`).getTime();
    const clock = berlinParts(new Date(utcMidnight));
    const asUtc = Date.UTC(clock.year, clock.month - 1, clock.day, clock.hour, clock.minute, clock.second);
    return utcMidnight - (asUtc - utcMidnight);
}

function berlinParts(date) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: BERLIN,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    }).formatToParts(date);
    const pick = (type) => Number(parts.find((part) => part.type === type).value);
    return {
        year: pick('year'),
        month: pick('month'),
        day: pick('day'),
        hour: pick('hour') % 24,
        minute: pick('minute'),
        second: pick('second'),
    };
}
