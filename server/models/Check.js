import mongoose, { Schema } from 'mongoose';

const CheckSchema = new Schema({
    productId: {
        type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true
    },
    sourceId: { type: Schema.Types.ObjectId, ref: 'Source', required: true },
    priceCents: { type: Number, default: null },
    raw: { type: String, default: '', maxlength: 200 },
    status: { type: String, enum: ['ok', 'error'], required: true },
    error: { type: String, default: '', maxlength: 40 },
    durationMs: { type: Number, default: 0 },
    modeUsed: { type: String, default: '' },
    checkedAt: { type: Date, default: Date.now },
});

CheckSchema.index({ sourceId: 1, checkedAt: -1 });
CheckSchema.index({ checkedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 });

export const Check = mongoose.models.Check || mongoose.model('Check', CheckSchema);
