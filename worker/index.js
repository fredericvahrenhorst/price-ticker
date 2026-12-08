import mongoose from 'mongoose';
import { closeBrowser } from '../lib/browser.js';
import { applyCheck } from '../lib/alarm.js';
import { scrapeSource } from '../lib/scrape.js';
import { Product } from '../server/models/Product.js';
import { Source } from '../server/models/Source.js';

const POLL_MS = 5000;
const STALE_MS = 10 * 60 * 1000;
let stopped = false;

async function connect() {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
    const dbName = process.env.MONGODB_DB || 'pricealarm';
    await mongoose.connect(uri, { dbName });
}

async function releaseStale() {
    const cutoff = new Date(Date.now() - STALE_MS);
    await Source.updateMany(
        { checking: true, updatedAt: { $lt: cutoff } },
        { $set: { checking: false } },
    );
}

async function claim() {
    const products = await Product.find({ active: true }).select('_id');
    if (!products.length) return null;
    return Source.findOneAndUpdate(
        {
            active: true,
            checking: { $ne: true },
            nextCheckAt: { $lte: new Date() },
            productId: { $in: products.map((item) => item._id) },
        },
        { $set: { checking: true } },
        { sort: { nextCheckAt: 1 }, new: true },
    );
}

async function tick() {
    await releaseStale();
    const source = await claim();
    if (!source) return false;
    const product = await Product.findById(source.productId);
    const minutes = source.intervalMinutes || product?.intervalMinutes || 360;
    try {
        if (product?.active) {
            const result = await scrapeSource(source);
            await applyCheck(source, product, result);
            console.log(`[price-alarm] checked source ${source._id} ${result.status}`);
        }
    } catch (error) {
        console.error('[price-alarm] check failed', error.message);
    } finally {
        await Source.updateOne({ _id: source._id }, {
            $set: {
                checking: false,
                nextCheckAt: new Date(Date.now() + minutes * 60 * 1000),
            },
        });
    }
    return true;
}

function delay(ms) {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
}

async function shutdown() {
    stopped = true;
    await closeBrowser();
    await mongoose.disconnect().catch(() => {});
    process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

async function loop() {
    await connect();
    console.log('[price-alarm] worker started');
    while (!stopped) {
        const worked = await tick().catch((error) => {
            console.error('[price-alarm] tick failed', error.message);
            return false;
        });
        await delay(worked ? 1000 : POLL_MS);
    }
}

loop().catch((error) => {
    console.error('[price-alarm] worker stopped', error.message);
    process.exit(1);
});
