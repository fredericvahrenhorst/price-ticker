import mongoose, { Schema } from 'mongoose';

const SourceSchema = new Schema({
    productId: {
        type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true
    },
    label: {
        type: String, required: true, trim: true, maxlength: 80
    },
    url: { type: String, required: true, maxlength: 2000 },
    match: { type: String, enum: ['attribute', 'classContains', 'css'], required: true },
    selectorKey: { type: String, required: true, maxlength: 300 },
    selectorValue: { type: String, default: '', maxlength: 200 },
    read: { type: String, enum: ['text', 'attribute'], default: 'text' },
    readAttribute: { type: String, default: '', maxlength: 80 },
    mode: { type: String, enum: ['auto', 'http', 'browser'], default: 'auto' },
    intervalMinutes: { type: Number, default: null },
    currency: { type: String, default: null },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    nextCheckAt: { type: Date, default: () => new Date() },
    checking: { type: Boolean, default: false },
    lastPriceCents: { type: Number, default: null },
    previousPriceCents: { type: Number, default: null },
    lastRaw: { type: String, default: '', maxlength: 200 },
    lastCheckedAt: { type: Date, default: null },
    lastStatus: { type: String, default: '' },
    lastError: { type: String, default: '', maxlength: 40 },
    lastModeUsed: { type: String, default: '' },
}, { timestamps: true });

SourceSchema.index({ active: 1, nextCheckAt: 1 });
SourceSchema.index({ productId: 1, sortOrder: 1 });

export const Source = mongoose.models.Source || mongoose.model('Source', SourceSchema);
