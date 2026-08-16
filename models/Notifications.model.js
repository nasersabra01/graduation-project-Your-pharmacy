const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({

    pharmacy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Pharmacies',
        required: true
    },

    medicine: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Medisenc',
        required: true
    },

    type: {
        type: String,
        enum: [
            'ADDED',
            'UPDATED',
            'DELETED'
        ],
        required: true
    },

    message: {
        type: String,
        required: true
    },

    isRead: {
        type: Boolean,
        default: false
    }

}, {
    timestamps: true
});


module.exports = mongoose.model('Notification', notificationSchema);