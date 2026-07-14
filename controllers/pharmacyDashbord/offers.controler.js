const Pharmacy = require('../../models/pharmacy.model');
const PhMedicen = require('../../models/PhMedicine.model');
const Offer = require('../../models/Offers.model');

const offersHome = async (req, res) => {
    try {
        const pharmacy = await Pharmacy.findById(req.params.id);
        const offerss = await Offer.find({ pharmacy: pharmacy._id })
            .populate({
                path: 'medicine',
                populate: {
                    path: 'medisenc'
                }
            })
            .sort({ createdAt: -1 });
        const searchQuery = req.query.q?.trim();

        let end_soon = offerss.filter(o => o.endDate && new Date(o.endDate) > new Date() && Math.ceil((new Date(o.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) <= 7);
        let exp = offerss.filter(o => (o.endDate === null && o.quantity <= 0) || (o.endDate !== null && new Date(o.endDate) < new Date()));
        let active= offerss.filter(o => o.endDate !== null && new Date(o.endDate) > new Date());


        offerss.forEach(o => {
            if ((o.endDate !== null && new Date(o.endDate) > new Date() && Math.ceil((new Date(o.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) <= 7) || (o.endDate === null && o.quantity <= o.alert_limit)) {
                o.status = 'ينتهي قريبا';
            } else if ((o.endDate === null && o.quantity <= 0) || (o.endDate !== null && new Date(o.endDate) < new Date())) {
                o.status = 'منتهي';
            } else if ((o.endDate !== null && new Date(o.endDate) > new Date()) || (o.endDate === null && o.quantity > o.alert_limit)) {
                o.status = 'نشط';
            }
        });
        let offers = offerss;
        const key = req.query.key?.trim();

        switch (key) {
            case 'active':
                offers = active;
                break;
            case 'soon':
                offers = end_soon;
                break;
            case 'exp':
                offers = exp;
                break;
            case 'all':
                offers = offers;
                break;
            default:
                offers = offers;
        }


        res.render('pharmacyDashbord/offers/offers_home', {
            page: 'العروضات',
            pharmacy,
            offers,
            q: searchQuery || '', end_soon, exp, active, offerss,
            msg: req.query.msg ? 'تم تحديث العروض.' : ''
        });
    } catch (error) {
        console.log(error);
    }
};

const addOfferPage = async (req, res) => {
    try {
        const pharmacy = await Pharmacy.findById(req.params.pharmacyId);
        const med = await PhMedicen.findById(req.params.medicineId).populate('medisenc');
        if (!med) {
            return res.redirect(`/medicine_home/${req.session.pharmId}?msg=1`);
        }
        res.render('pharmacyDashbord/offers/add_offer', {
            page: 'إضافة عرض جديد',
            pharmacy, med
        });
    } catch (error) {
        console.log(error);
    }
};

const addOffer = async (req, res) => {
    try {
        const pharmacy = await Pharmacy.findById(req.params.pharmacyId);
        const med = await PhMedicen.findById(req.params.medicineId).populate('medisenc');

        if (!pharmacy) {
            return res.json({ success: false, msg: 'الصيدلية غير موجودة.' });
        }

        if (!med) {
            return res.redirect(`/medicine_home/${req.session.pharmId}?msg=1`);
        }

        const { offerPrice, discountPercentage, startDate, endDate } = req.body;

        if (!offerPrice || !discountPercentage || !startDate) {
            return res.json({ success: false, msg: 'يرجى ملء جميع الحقول المطلوبة.' });
        }

        const offerPriceNun = Number(offerPrice);
        const discountPercentageNun = Number(discountPercentage);
        const startDateDa = new Date(startDate);
        const endDateDa = endDate ? new Date(endDate) : null;

        if (isNaN(offerPriceNun) || isNaN(discountPercentageNun)) {
            return res.json({ success: false, msg: 'الرجاء إدخال قيم رقمية صحيحة للأسعار والنسبة.' });
        }

        if (offerPriceNun <= 0) {
            return res.json({ success: false, msg: 'سعر العرض يجب أن يكون أكبر من الصفر.' });
        }





        if (offerPriceNun >= med.selling_price) {
            return res.json({ success: false, msg: 'سعر العرض يجب أن يكون أقل من السعر الأصلي للدواء.' });
        }

        if (endDateDa && endDateDa <= startDateDa) {
            return res.json({ success: false, msg: 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية.' });
        }

        const offer = new Offer({
            pharmacy: pharmacy._id,
            medicine: med._id,
            offerPrice: offerPriceNun,
            discountPercentage: discountPercentageNun,
            startDate: startDateDa,
            endDate: endDateDa || null,
        });

        await offer.save();

        await PhMedicen.findByIdAndUpdate(med._id, { offer: true });

        return res.json({
            success: true,
            msg: 'تم إضافة العرض بنجاح.',
            redirect: `/offers_home/${pharmacy._id}`
        });
    } catch (error) {
        console.log(error);
        return res.json({ success: false, msg: 'حدث خطأ أثناء إضافة العرض.' });
    }
};

module.exports = {
    offersHome,
    addOfferPage,
    addOffer
};
