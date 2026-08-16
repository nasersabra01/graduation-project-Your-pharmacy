const mongoose = require('mongoose');

const medisencSchema = new mongoose.Schema({
    medName_ar: {
        type: String,
        required: true,
        index: true
    },
    medName_en: {
        type: String,
        required: true,
        unique: true
    },
    active_ingredient: {
        type: String,
    },
    category: {
        type: String,
        required: true,
    },
    med_form: {
        type: String,
        required: true,
    },
    concentration: {
        type: Number,
        required: true,
    },
    mg: {
        type: String,
        required: true,
    },
    units: {
        type: Number,
    },
    need_prescription: {
        type: Boolean,
        default: false,
        required: true,
    },
    origin_country: { type: String, required: true },
    use_instructions: { type: String, required: true, },
    side_effects: { type: String, required: true },

}, { timestamps: true });

module.exports = mongoose.model('Medisenc', medisencSchema);