const mongoose = require('mongoose');

const pharmacyRatingSchema = new mongoose.Schema({
    pharmacy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Pharmacies',
        required: true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    rating: {
        type: Number,
        min: 1,
        max: 5,
        required: true
    },
    comment: {
        type: String,
        default: ''
    }
}, { timestamps: true });

pharmacyRatingSchema.index({ pharmacy: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('PharmacyRating', pharmacyRatingSchema);
