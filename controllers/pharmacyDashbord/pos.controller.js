const Pharmacy = require('../../models/pharmacy.model');
const Medisenc = require('../../models/Medisenc.model');
const PhMedicine = require('../../models/PhMedicine.model');
const Offer = require('../../models/Offers.model');
const Sale = require('../../models/Sale.model');

// Helper: attach active offers prices to medicines array
const attachOffers = async (pharmacyId, medicines) => {
    const now = new Date();
    const activeOffers = await Offer.find({
        pharmacy: pharmacyId,
        isActive: true,
        startDate: { $lte: now },
        $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: { $gte: now } }]
    }).lean();

    const offersMap = new Map();
    activeOffers.forEach(o => offersMap.set(o.medicine.toString(), o));

    return medicines.map(med => {
        const m = med.toObject ? med.toObject() : { ...med };
        const offer = offersMap.get(m._id.toString());
        if (offer) {
            m.currentOffer = offer;
            m.effectivePrice = offer.offerPrice;
            m.discountAmount = Math.max(0, m.selling_price - offer.offerPrice);
            m.discountPercentage = offer.discountPercentage || Math.round(((m.selling_price - offer.offerPrice) / m.selling_price) * 100);
        } else {
            m.currentOffer = null;
            m.effectivePrice = m.selling_price;
            m.discountAmount = 0;
            m.discountPercentage = 0;
        }
        return m;
    });
};

// GET /pos/:id  — Main POS Page
const posPage = async (req, res) => {
    try {
        const pharmacy = await Pharmacy.findById(req.params.id);
        if (!pharmacy) return res.status(404).send('الصيدلية غير موجودة');

        const rawMeds = await PhMedicine.find({ pharmacy: pharmacy._id, quantity: { $gt: 0 } })
            .populate('medisenc').sort({ updatedAt: -1 }).limit(100);

        const medicines = await attachOffers(pharmacy._id, rawMeds);
        const categories = (await Medisenc.distinct('category')).filter(Boolean);

        const start = new Date(); start.setHours(0, 0, 0, 0);
        const end   = new Date(); end.setHours(23, 59, 59, 999);

        const todaySales = await Sale.find({ pharmacy: pharmacy._id, createdAt: { $gte: start, $lte: end } })
            .sort({ createdAt: -1 }).lean();

        const todayStats = {
            totalAmount:    todaySales.reduce((s, x) => s + (Number(x.grandTotal) || 0), 0).toFixed(2),
            invoicesCount:  todaySales.length,
            itemsCount:     todaySales.reduce((s, x) => s + (Number(x.totalQuantity) || 0), 0)
        };

        res.render('pharmacyDashbord/pos/pos_home', {
            pharmacy,
            medicines,
            categories,
            todayStats,
            recentSales: todaySales.slice(0, 10),
            page: 'نقطة بيع (POS)',
            activeTab: 'pos'
        });
    } catch (err) {
        console.error('posPage error:', err);
        res.status(500).send('حدث خطأ في تحميل صفحة نقطة البيع');
    }
};

// GET /pos/:id/search  — Live search JSON API
const searchMedicines = async (req, res) => {
    try {
        const pharmacyId = req.params.id;
        const q = (req.query.q || '').trim();
        const category = (req.query.category || '').trim();

        let medisencIds = null;

        if (q || (category && category !== 'all')) {
            const filter = {};
            if (category && category !== 'all') filter.category = category;
            if (q) {
                const rx = new RegExp(q, 'i');
                filter.$or = [
                    { medName_ar: rx }, { medName_en: rx },
                    { active_ingredient: rx }, { category: rx },
                    { med_form: rx }
                ];
            }
            const matched = await Medisenc.find(filter).select('_id');
            medisencIds = matched.map(m => m._id);
            if (medisencIds.length === 0) return res.json({ success: true, medicines: [] });
        }

        const phFilter = { pharmacy: pharmacyId, quantity: { $gt: 0 } };
        if (medisencIds) phFilter.medisenc = { $in: medisencIds };

        const rawMeds = await PhMedicine.find(phFilter).populate('medisenc').sort({ updatedAt: -1 }).limit(60);
        const medicines = await attachOffers(pharmacyId, rawMeds);

        res.json({ success: true, medicines });
    } catch (err) {
        console.error('searchMedicines error:', err);
        res.status(500).json({ success: false, message: 'فشل في البحث عن الأدوية' });
    }
};

// POST /pos/:id/checkout  — Complete sale & deduct inventory
const checkoutSale = async (req, res) => {
    try {
        const pharmacyId = req.params.id;
        const { items, paidAmount = 0, paymentMethod = 'نقدي', customerName = '', customerPhone = '', notes = '' } = req.body;

        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ success: false, message: 'سلة المبيعات فارغة.' });
        }

        const pharmacy = await Pharmacy.findById(pharmacyId);
        if (!pharmacy) return res.status(404).json({ success: false, message: 'الصيدلية غير موجودة' });

        const now = new Date();
        const populatedItems = [];
        let subtotal = 0, totalDiscount = 0, grandTotal = 0, totalQty = 0;

        for (const item of items) {
            const qty = parseInt(item.quantity, 10);
            if (isNaN(qty) || qty <= 0) {
                return res.status(400).json({ success: false, message: 'كمية غير صالحة.' });
            }

            const phMed = await PhMedicine.findOne({ _id: item.medicineId, pharmacy: pharmacyId }).populate('medisenc');
            if (!phMed) return res.status(404).json({ success: false, message: 'دواء غير موجود في مخزون الصيدلية.' });

            if (phMed.quantity < qty) {
                const name = phMed.medisenc?.medName_ar || 'الدواء';
                return res.status(400).json({
                    success: false,
                    message: `الكمية المطلوبة من "${name}" (${qty}) تتجاوز الرصيد المتاح (${phMed.quantity}).`
                });
            }

            const offer = await Offer.findOne({
                pharmacy: pharmacyId, medicine: phMed._id, isActive: true,
                startDate: { $lte: now },
                $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: { $gte: now } }]
            });

            const origPrice  = phMed.selling_price;
            const unitPrice  = offer ? offer.offerPrice : origPrice;
            const discPerQty = Math.max(0, origPrice - unitPrice);

            subtotal      += origPrice * qty;
            totalDiscount += discPerQty * qty;
            grandTotal    += unitPrice  * qty;
            totalQty      += qty;

            populatedItems.push({
                phMedId: phMed._id,
                medicine: phMed._id,
                medisencRef: phMed.medisenc?._id || null,
                medName_ar: phMed.medisenc?.medName_ar || 'دواء',
                medName_en: phMed.medisenc?.medName_en || '',
                category:   phMed.medisenc?.category  || '',
                med_form:   phMed.medisenc?.med_form  || '',
                concentration: phMed.medisenc?.concentration || null,
                mg:         phMed.medisenc?.mg        || '',
                quantity: qty,
                unitPrice,
                originalPrice: origPrice,
                discount: discPerQty * qty,
                totalPrice: unitPrice * qty
            });
        }

        // Deduct inventory
        for (const item of populatedItems) {
            await PhMedicine.findByIdAndUpdate(item.phMedId, { $inc: { quantity: -item.quantity } });
        }

        // Generate unique invoice number
        const datePart   = now.toISOString().slice(0, 10).replace(/-/g, '');
        const suffix     = Math.floor(1000 + Math.random() * 9000);
        const invoiceNumber = `INV-${datePart}-${suffix}`;

        const paid   = Number(paidAmount) || grandTotal;
        const change = paid >= grandTotal ? paid - grandTotal : 0;

        const sale = new Sale({
            pharmacy: pharmacy._id,
            invoiceNumber,
            items: populatedItems.map(({ phMedId, ...rest }) => rest),
            totalItemsCount: populatedItems.length,
            totalQuantity: totalQty,
            subtotal, discount: totalDiscount, grandTotal,
            paidAmount: paid, changeAmount: change,
            paymentMethod, customerName, customerPhone, notes
        });
        await sale.save();

        res.json({
            success: true,
            message: 'تم إتمام عملية البيع وخصم الكمية من المخزون بنجاح!',
            sale: {
                _id: sale._id,
                invoiceNumber: sale.invoiceNumber,
                pharmacyName: pharmacy.pharmName,
                pharmacyAddress: pharmacy.address || '',
                pharmacyPhone: pharmacy.phone || '',
                createdAt: sale.createdAt,
                items: sale.items,
                totalItemsCount: sale.totalItemsCount,
                totalQuantity: sale.totalQuantity,
                subtotal: sale.subtotal,
                discount: sale.discount,
                grandTotal: sale.grandTotal,
                paidAmount: sale.paidAmount,
                changeAmount: sale.changeAmount,
                paymentMethod: sale.paymentMethod,
                customerName: sale.customerName,
                notes: sale.notes
            }
        });

    } catch (err) {
        console.error('checkoutSale error:', err);
        res.status(500).json({ success: false, message: 'حدث خطأ أثناء إتمام عملية البيع: ' + err.message });
    }
};

// GET /pos/:id/sales  — Sales history JSON
const getRecentSales = async (req, res) => {
    try {
        const pharmacyId = req.params.id;
        const page  = parseInt(req.query.page,  10) || 1;
        const limit = parseInt(req.query.limit, 10) || 20;

        const total = await Sale.countDocuments({ pharmacy: pharmacyId });
        const sales = await Sale.find({ pharmacy: pharmacyId })
            .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean();

        res.json({ success: true, sales, total, page, pages: Math.ceil(total / limit) });
    } catch (err) {
        console.error('getRecentSales error:', err);
        res.status(500).json({ success: false, message: 'فشل في جلب سجل المبيعات' });
    }
};

// GET /pos/:id/invoice/:saleId
const getInvoiceDetails = async (req, res) => {
    try {
        const sale = await Sale.findOne({ _id: req.params.saleId, pharmacy: req.params.id })
            .populate('pharmacy', 'pharmName address phone email');
        if (!sale) return res.status(404).json({ success: false, message: 'الفاتورة غير موجودة' });
        res.json({ success: true, sale });
    } catch (err) {
        console.error('getInvoiceDetails error:', err);
        res.status(500).json({ success: false, message: 'فشل في جلب تفاصيل الفاتورة' });
    }
};

module.exports = { posPage, searchMedicines, checkoutSale, getRecentSales, getInvoiceDetails };
