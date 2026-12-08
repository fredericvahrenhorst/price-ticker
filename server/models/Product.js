import mongoose, { Schema } from 'mongoose';

const ProductSchema = new Schema({
    name: {
        type: String, required: true, trim: true, maxlength: 120
    },
    notes: { type: String, default: '', maxlength: 4000 },
    currency: {
        type: String, default: 'EUR', uppercase: true, match: /^[A-Z]{3}$/
    },
    intervalMinutes: {
        type: Number, default: 360, min: 15, max: 10080
    },
    targetPriceCents: { type: Number, default: null },
    notifyOnChange: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    alarmLatched: { type: Boolean, default: false },
    lastCheckedAt: { type: Date, default: null },
    cheapestPriceCents: { type: Number, default: null },
    cheapestSourceId: { type: Schema.Types.ObjectId, default: null },
    imageUrl: { type: String, default: '', maxlength: 2000 },
    mailDay: { type: String, default: '' },
    mailCount: { type: Number, default: 0 },
}, { timestamps: true });

ProductSchema.index({ active: 1, name: 1 });

export const Product = mongoose.models.Product || mongoose.model('Product', ProductSchema);
