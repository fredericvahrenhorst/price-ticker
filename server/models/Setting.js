import mongoose, { Schema } from 'mongoose';

const SettingSchema = new Schema({
    key: { type: String, required: true, unique: true },
    maxMailsPerProductPerDay: {
        type: Number, default: 1, min: 0, max: 24
    },
}, { timestamps: true });

export const Setting = mongoose.models.Setting || mongoose.model('Setting', SettingSchema);
