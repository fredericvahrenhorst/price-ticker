import { berlinDay, berlinMidnight } from './day.js';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const TIME_STEPS = [15, 30, 60, 120, 180, 240, 360, 720, 1440];

export function axisMarks(startMs, endMs, max = 6) {
    const start = Number(startMs);
    const end = Math.max(Number(endMs), start + MINUTE);
    if (end - start <= 36 * HOUR) {
        return timeMarks(start, end, max).map((at) => ({ at, kind: 'time' }));
    }
    return dayMarks(start, end, max).map((at) => ({ at, kind: 'day' }));
}

function timeMarks(start, end, max) {
    const span = end - start;
    let step = 1440 * MINUTE;
    for (const minutes of TIME_STEPS) {
        const size = minutes * MINUTE;
        if (Math.floor(span / size) + 1 <= max) {
            step = size;
            break;
        }
    }
    const marks = [];
    for (let time = start; time <= end && marks.length < max; time += step) {
        marks.push(time);
    }
    if (!marks.length) marks.push(start);
    return marks;
}

function dayMarks(start, end, max) {
    const days = [];
    let day = berlinDay(new Date(start));
    const last = berlinDay(new Date(end));
    while (day <= last && days.length < 400) {
        days.push(berlinMidnight(new Date(`${day}T12:00:00Z`)));
        day = nextDate(day);
    }
    return pick(days, max);
}

function pick(values, max) {
    if (values.length <= max) return values;
    const chosen = [];
    const seen = new Set();
    for (let index = 0; index < max; index += 1) {
        const at = Math.round((index * (values.length - 1)) / (max - 1));
        if (!seen.has(at)) {
            seen.add(at);
            chosen.push(values[at]);
        }
    }
    return chosen;
}

function nextDate(day) {
    const [year, month, date] = day.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, date + 1)).toISOString().slice(0, 10);
}

export function rangeStart(days, now = new Date()) {
    if (days <= 1) return berlinMidnight(now);
    const today = berlinDay(now);
    const [year, month, date] = today.split('-').map(Number);
    const day = new Date(Date.UTC(year, month - 1, date - (days - 1))).toISOString().slice(0, 10);
    return berlinMidnight(new Date(`${day}T12:00:00Z`));
}
