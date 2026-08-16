const mongoose = require('mongoose');

const medisencSchema = new mongoose.Schema({
    medisenc: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Medisenc',
        required: true,
    },
    pharmacy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Pharmacies',
        required: true,
    },
    selling_price: {
        type: Number,
        required: true,
    },
    wholesale_price: {
        type: Number,
        required: true,
    },
    quantity: {
        type: Number,
        required: true,
    },
    alert_limit: {
        type: Number,
        required: true,
    },
    exp_date: {
        type: Date,
        required: true,
    },
    offer: {
        type: Boolean,
        default: false,
    }

}, { timestamps: true });

module.exports = mongoose.model('PhMedicine', medisencSchema);