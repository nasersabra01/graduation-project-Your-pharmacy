const Pharmacy = require('../../models/pharmacy.model');
const PhMedicen = require('../../models/PhMedicine.model');
const Offer = require('../../models/Offers.model');

// ─────────────────────────────────────────────
// صفحة قائمة العروض
// ─────────────────────────────────────────────
const offersHome = async (req, res) => {
    try {
        const pharmacy = await Pharmacy.findById(req.params.id);

        if (!pharmacy) {
            return res.redirect('/pharmacies');
        }

        const offerss = await Offer.find({ pharmacy: pharmacy._id })
            .populate({
                path: 'medicine',
                populate: {
                    path: 'medisenc'
                }
            })
            .sort({ createdAt: -1 });

        const searchQuery = req.query.q?.trim() || "";

        // تصفية حسب الحالة
        const active   = offerss.filter(o => o.status === "نشط");
        const end_soon = offerss.filter(o => o.status === "ينتهي قريباً");
        const exp      = offerss.filter(o => o.status === "منتهي");
        const pending  = offerss.filter(o => o.status === "لم يبدأ");
        const stopped  = offerss.filter(o => o.status === "متوقف");

        let offers = offerss;
        const key = req.query.key?.trim();

        switch (key) {
            case "active":  offers = active;   break;
            case "soon":    offers = end_soon;  break;
            case "exp":     offers = exp;       break;
            case "pending": offers = pending;   break;
            case "stopped": offers = stopped;   break;
            case "all":
            default:        offers = offerss;   break;
        }

        // تصفية بالبحث
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            offers = offers.filter(o => {
                const name_ar = o.medicine?.medisenc?.medName_ar?.toLowerCase() || '';
                const name_en = o.medicine?.medisenc?.medName_en?.toLowerCase() || '';
                return name_ar.includes(q) || name_en.includes(q);
            });
        }

        let msg = '';
        if (req.query.msg === 'added')   msg = 'تم إضافة العرض بنجاح.';
        if (req.query.msg === 'updated') msg = 'تم تحديث العرض بنجاح.';
        if (req.query.msg === 'deleted') msg = 'تم حذف العرض بنجاح.';
        if (req.query.msg === 'toggled') msg = 'تم تغيير حالة العرض بنجاح.';

        res.render("pharmacyDashbord/offers/offers_home", {
            page: "العروض",
            pharmacy,
            offers,
            offerss,
            active,
            end_soon,
            exp,
            pending,
            stopped,
            q: searchQuery,
            msg,
            currentKey: key || 'all'
        });

    } catch (error) {
        console.log(error);
        res.redirect('/');
    }
};

// ─────────────────────────────────────────────
// صفحة إضافة عرض
// ─────────────────────────────────────────────
const addOfferPage = async (req, res) => {
    try {
        const pharmacy = await Pharmacy.findById(req.params.pharmacyId);

        if (!pharmacy) {
            return res.redirect('/');
        }

        // جلب معرفات الأدوية التي لها عروض فعالة
        const activeOffers = await Offer.find({
            pharmacy: pharmacy._id,
            isActive: true
        }).select('medicine');

        const activeMedIds = new Set(activeOffers.map(o => o.medicine.toString()));

        // جلب جميع أدوية الصيدلية مع علامة hasActiveOffer
        const allMeds = await PhMedicen.find({ pharmacy: pharmacy._id })
            .populate('medisenc')
            .lean();

        // إضافة علامة hasActiveOffer لكل دواء
        const medsWithFlag = allMeds.map(m => ({
            ...m,
            hasActiveOffer: activeMedIds.has(m._id.toString())
        }));

        // الأدوية المتاحة فقط (بدون عروض فعالة)
        const availableMeds = medsWithFlag.filter(m => !m.hasActiveOffer);

        // الدواء المحدد مسبقاً (إن وُجد من query)
        const selectedMedId = req.query.medicine || null;

        res.render('pharmacyDashbord/offers/add_offer', {
            page: 'إضافة عرض جديد',
            pharmacy,
            allMeds: medsWithFlag,
            availableMeds,
            selectedMedId,
            medsJson: JSON.stringify(medsWithFlag)
        });

    } catch (error) {
        console.log(error);
        res.redirect('/');
    }
};

// ─────────────────────────────────────────────
// حفظ العرض الجديد
// ─────────────────────────────────────────────
const addOffer = async (req, res) => {
    try {
        const pharmacy = await Pharmacy.findById(req.params.pharmacyId);
        const med = await PhMedicen.findById(req.params.medicineId).populate('medisenc');

        if (!pharmacy) {
            return res.json({ success: false, msg: 'الصيدلية غير موجودة.' });
        }

        if (!med) {
            return res.json({ success: false, msg: 'الدواء غير موجود.' });
        }

        // التحقق من عدم وجود عرض فعال لهذا الدواء
        const exists = await Offer.findOne({
            pharmacy: pharmacy._id,
            medicine: med._id,
            isActive: true
        });

        if (exists) {
            return res.json({
                success: false,
                msg: "يوجد عرض فعال بالفعل لهذا الدواء."
            });
        }

        const { offerPrice, startDate, endDate } = req.body;

        if (!offerPrice || !startDate) {
            return res.json({ success: false, msg: 'يرجى ملء جميع الحقول المطلوبة.' });
        }

        const offerPriceNum = Number(offerPrice);
        const startDateObj  = new Date(startDate);
        const endDateObj    = endDate ? new Date(endDate) : null;

        if (isNaN(offerPriceNum)) {
            return res.json({ success: false, msg: 'الرجاء إدخال قيمة رقمية صحيحة لسعر العرض.' });
        }

        if (offerPriceNum <= 0) {
            return res.json({ success: false, msg: 'سعر العرض يجب أن يكون أكبر من الصفر.' });
        }

        if (offerPriceNum >= med.selling_price) {
            return res.json({ success: false, msg: 'سعر العرض يجب أن يكون أقل من السعر الأصلي للدواء.' });
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (startDateObj < today) {
            return res.json({ success: false, msg: 'تاريخ البداية لا يمكن أن يكون في الماضي.' });
        }

        if (endDateObj && endDateObj <= startDateObj) {
            return res.json({ success: false, msg: 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية.' });
        }

        const discountPercentage = Number(
            (((med.selling_price - offerPriceNum) / med.selling_price) * 100).toFixed(2)
        );

        const offer = new Offer({
            pharmacy:           pharmacy._id,
            medicine:           med._id,
            offerPrice:         offerPriceNum,
            discountPercentage,
            startDate:          startDateObj,
            endDate:            endDateObj || null,
        });

        await offer.save();
        await PhMedicen.findByIdAndUpdate(med._id, { offer: true });

        return res.json({
            success: true,
            msg: 'تم إضافة العرض بنجاح.',
            redirect: `/offers_home/${pharmacy._id}?msg=added`
        });

    } catch (error) {
        console.log(error);
        return res.json({ success: false, msg: 'حدث خطأ أثناء إضافة العرض.' });
    }
};

// ─────────────────────────────────────────────
// صفحة تعديل العرض
// ─────────────────────────────────────────────
const editOfferPage = async (req, res) => {
    try {
        const pharmacy = await Pharmacy.findById(req.params.pharmacyId);
        const offer = await Offer.findById(req.params.offerId)
            .populate({ path: 'medicine', populate: { path: 'medisenc' } });

        if (!pharmacy || !offer) {
            return res.redirect(`/offers_home/${req.params.pharmacyId}`);
        }

        res.render('pharmacyDashbord/offers/edit_offer', {
            page: 'تعديل العرض',
            pharmacy,
            offer
        });

    } catch (error) {
        console.log(error);
        res.redirect(`/offers_home/${req.params.pharmacyId}`);
    }
};

// ─────────────────────────────────────────────
// حفظ تعديل العرض
// ─────────────────────────────────────────────
const editOffer = async (req, res) => {
    try {
        const offer = await Offer.findById(req.params.offerId)
            .populate('medicine');

        if (!offer) {
            return res.json({ success: false, msg: 'العرض غير موجود.' });
        }

        const med = await PhMedicen.findById(offer.medicine._id);

        const { offerPrice, startDate, endDate } = req.body;

        if (!offerPrice || !startDate) {
            return res.json({ success: false, msg: 'يرجى ملء جميع الحقول المطلوبة.' });
        }

        const offerPriceNum = Number(offerPrice);
        const startDateObj  = new Date(startDate);
        const endDateObj    = endDate ? new Date(endDate) : null;

        if (isNaN(offerPriceNum) || offerPriceNum <= 0) {
            return res.json({ success: false, msg: 'سعر العرض غير صحيح.' });
        }

        if (offerPriceNum >= med.selling_price) {
            return res.json({ success: false, msg: 'سعر العرض يجب أن يكون أقل من السعر الأصلي.' });
        }

        if (endDateObj && endDateObj <= startDateObj) {
            return res.json({ success: false, msg: 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية.' });
        }

        const discountPercentage = Number(
            (((med.selling_price - offerPriceNum) / med.selling_price) * 100).toFixed(2)
        );

        offer.offerPrice         = offerPriceNum;
        offer.discountPercentage = discountPercentage;
        offer.startDate          = startDateObj;
        offer.endDate            = endDateObj || null;

        await offer.save();

        return res.json({
            success: true,
            msg: 'تم تحديث العرض بنجاح.',
            redirect: `/offers_home/${req.params.pharmacyId}?msg=updated`
        });

    } catch (error) {
        console.log(error);
        return res.json({ success: false, msg: 'حدث خطأ أثناء تحديث العرض.' });
    }
};

// ─────────────────────────────────────────────
// إيقاف / تفعيل العرض
// ─────────────────────────────────────────────
const toggleOffer = async (req, res) => {
    try {
        const offer = await Offer.findById(req.params.offerId);

        if (!offer) {
            return res.json({ success: false, msg: 'العرض غير موجود.' });
        }

        offer.isActive = !offer.isActive;
        await offer.save();

        // تحديث حالة العرض في الدواء
        await PhMedicen.findByIdAndUpdate(offer.medicine, { offer: offer.isActive });

        return res.json({
            success: true,
            isActive: offer.isActive,
            msg: offer.isActive ? 'تم تفعيل العرض.' : 'تم إيقاف العرض.',
        });

    } catch (error) {
        console.log(error);
        return res.json({ success: false, msg: 'حدث خطأ أثناء تغيير حالة العرض.' });
    }
};

// ─────────────────────────────────────────────
// حذف العرض
// ─────────────────────────────────────────────
const deleteOffer = async (req, res) => {
    try {
        const offer = await Offer.findById(req.params.offerId);

        if (!offer) {
            return res.json({ success: false, msg: 'العرض غير موجود.' });
        }

        const medicineId = offer.medicine;
        await Offer.findByIdAndDelete(req.params.offerId);

        // التحقق من وجود عروض أخرى نشطة لنفس الدواء
        const remainingOffers = await Offer.findOne({ medicine: medicineId, isActive: true });
        if (!remainingOffers) {
            await PhMedicen.findByIdAndUpdate(medicineId, { offer: false });
        }

        return res.json({
            success: true,
            msg: 'تم حذف العرض بنجاح.',
            redirect: `/offers_home/${req.params.pharmacyId}?msg=deleted`
        });

    } catch (error) {
        console.log(error);
        return res.json({ success: false, msg: 'حدث خطأ أثناء حذف العرض.' });
    }
};

module.exports = {
    offersHome,
    addOfferPage,
    addOffer,
    editOfferPage,
    editOffer,
    toggleOffer,
    deleteOffer
};
