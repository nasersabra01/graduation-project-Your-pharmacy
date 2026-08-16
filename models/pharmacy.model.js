const mongoose = require('mongoose');

const pharmSchema = new mongoose.Schema({
    pharmName: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true 
    },
    owner: {
        type: String,
        required: true,
    },
    phone: {
        type: String,
        required: true,
    },
    address: {
        type: String,
        required: true,
    },
    city: {
        type: String,
        enum: ['غزة', 'الوسطى', 'خانيونس', 'رفح', 'الشمال'],
        required: true,
    },
    license: {
        type: String,
        required: true,
    },
    detailedAddress: {
        type: String,
        default: '',
        trim: true
    },
    workHours: {
        type: String,
        default: '08:00 - 18:00',
    },
    femalePharmacistHours: {
        type: String,
        default: '',
        trim: true
    },
    malePharmacistHours: {
        type: String,
        default: '',
        trim: true
    },
    userNotes: {
        type: String,
        default: '',
        trim: true
    },
    socialLinks: {
        facebook: { type: String, default: '' },
        instagram: { type: String, default: '' },
        whatsapp: { type: String, default: '' },
        website: { type: String, default: '' },
    },
    password: {
        type: String,
        required: true,
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    isLOggedIn: {
        type: Boolean,
        default: false,
    },
    location: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point'
        },
        coordinates: {
            type: [Number], // [longitude, latitude]
            default: undefined
        }
    }
}, { timestamps: true });

pharmSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Pharmacies', pharmSchema);