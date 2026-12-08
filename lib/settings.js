import { Setting } from '../server/models/Setting.js';

export async function getSettings() {
    const existing = await Setting.findOne({ key: 'default' });
    if (existing) return existing;
    return Setting.create({ key: 'default', maxMailsPerProductPerDay: 1 });
}
