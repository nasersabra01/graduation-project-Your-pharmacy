const mongoose = require('mongoose');

const saleItemSchema = new mongoose.Schema({
    medicine: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'PhMedicine',
        required: true,
    },
    medisencRef: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Medisenc'
    },
    medName_ar: { type: String, required: true },
    medName_en: { type: String, default: '' },
    category: { type: String, default: '' },
    med_form: { type: String, default: '' },
    concentration: { type: Number },
    mg: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true },
    originalPrice: { type: Number },
    discount: { type: Number, default: 0 },
    totalPrice: { type: Number, required: true }
}, { _id: false });

const saleSchema = new mongoose.Schema({
    pharmacy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Pharmacies',
        required: true,
        index: true,
    },
    invoiceNumber: {
        type: String,
        required: true,
        unique: true,
        index: true,
    },
    items: [saleItemSchema],
    totalItemsCount: { type: Number, default: 0 },
    totalQuantity: { type: Number, default: 0 },
    subtotal: { type: Number, required: true, default: 0 },
    discount: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true, default: 0 },
    paidAmount: { type: Number, default: 0 },
    changeAmount: { type: Number, default: 0 },
    paymentMethod: {
        type: String,
        enum: ['نقدي', 'بطاقة', 'أخرى'],
        default: 'نقدي',
    },
    customerName: { type: String, default: '' },
    customerPhone: { type: String, default: '' },
    notes: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Sale', saleSchema);
