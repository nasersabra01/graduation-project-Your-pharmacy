const mongoose = require('mongoose');

const licenseSchema = new mongoose.Schema({
    pharmacyName: {
        type: String,
        required: true,
        trim: true
    },
    licenseNumber: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true
    },
    ownerName: {
        type: String,
        default: '',
        trim: true
    },
    phone: {
        type: String,
        default: '',
        trim: true
    },
    city: {
        type: String,
        default: '',
        trim: true,
        index: true
    },
    address: {
        type: String,
        default: '',
        trim: true
    },
    status: {
        type: String,
        enum: ['active', 'expired'],
        default: 'active',
        index: true
    }
}, { timestamps: true });

// Text search index for quick queries
licenseSchema.index({
    pharmacyName: 'text',
    licenseNumber: 'text',
    ownerName: 'text',
    phone: 'text',
    address: 'text'
});

module.exports = mongoose.model('License', licenseSchema);
