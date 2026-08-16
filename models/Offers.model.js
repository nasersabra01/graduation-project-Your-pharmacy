const mongoose = require('mongoose');

const offerSchema = new mongoose.Schema({
    pharmacy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Pharmacies',
        required: true
    },
    medicine: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'PhMedicine',
        required: true
    },
    offerPrice: {
        type: Number,
        required: true,
        min: 0
    },
    discountPercentage: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    startDate: {
        type: Date,
        default: Date.now,
        required: true
    },
    endDate: {
        type: Date,
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

offerSchema.virtual('status').get(function () {

    const now = new Date();

    if (!this.isActive) {
        return "متوقف";
    }

    if (this.startDate > now) {
        return "لم يبدأ";
    }

    if (this.endDate && this.endDate < now) {
        return "منتهي";
    }

    if (this.endDate) {

        const daysLeft = Math.ceil(
            (this.endDate.getTime() - now.getTime()) /
            (1000 * 60 * 60 * 24)
        );

        if (daysLeft <= 7) {
            return "ينتهي قريباً";
        }
    }

    return "نشط";
});

offerSchema.virtual('daysLeft').get(function () {

    if (!this.endDate) return null;

    const now = new Date();

    return Math.ceil(
        (this.endDate.getTime() - now.getTime()) /
        (1000 * 60 * 60 * 24)
    );

});

offerSchema.set('toObject', { virtuals: true });
offerSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Offers', offerSchema);
