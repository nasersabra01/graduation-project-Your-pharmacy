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
}, { timestamps: true });

module.exports = mongoose.model('Pharmacies', pharmSchema);