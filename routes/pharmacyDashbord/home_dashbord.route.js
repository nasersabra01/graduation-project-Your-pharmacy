const express = require('express');
const router = express.Router();

const { isAuth } = require('../../middleware/auth');
const notificationCounter = require('../../middleware/medStataus');
const Pharmacy = require('../../models/pharmacy.model');
const PhMedicine = require('../../models/PhMedicine.model');
const Offers = require('../../models/Offers.model');
const Tips = require('../../models/Tips.model');
const PharmacyRating = require('../../models/pharmacyRating.model');

const normalizeWorkHours = (value) => {
    if (!value || !String(value).trim()) {
        return '8:00 AM - 6:00 PM';
    }

    const text = String(value).trim();
    if (/AM|PM/i.test(text)) {
        return text.replace(/\s+/g, ' ').replace(/am/gi, 'AM').replace(/pm/gi, 'PM');
    }

    const match = text.match(/(\d{1,2})(?::(\d{2}))?\s*-\s*(\d{1,2})(?::(\d{2}))?/i);
    if (match) {
        const formatHour = (hour, minute = '00') => {
            const h = Number(hour);
            const normalizedHour = h % 12 === 0 ? 12 : h % 12;
            const suffix = h >= 12 ? 'PM' : 'AM';
            return normalizedHour + ':' + String(minute).padStart(2, '0') + ' ' + suffix;
        };

        return formatHour(match[1], match[2] || '00') + ' - ' + formatHour(match[3], match[4] || '00');
    }

    return text;
};

router.get('/pharmacy_dashbord/:id', isAuth, notificationCounter, async (req, res) => {
    try {
        const pharmacy = await Pharmacy.findById(req.params.id);

        if (!pharmacy) {
            return res.status(404).send('الصيدلية غير موجودة');
        }

        const activeTab = req.query.tab === 'settings' ? 'settings' : 'overview';
        const message = req.query.status === 'success' ? 'تم حفظ الإعدادات بنجاح.' : null;

        const pharmacyData = pharmacy.toObject ? pharmacy.toObject() : pharmacy;
        pharmacyData.workHours = normalizeWorkHours(pharmacy.workHours);

        // إحداثيات الموقع
        var loc = null;
        if (pharmacy.location && pharmacy.location.coordinates && pharmacy.location.coordinates.length === 2) {
            loc = { lng: pharmacy.location.coordinates[0], lat: pharmacy.location.coordinates[1] };
        }

        // بيانات صفحة Overview
        var stats = { medicinesCount: 0, activeOffersCount: 0, totalOffersCount: 0, tipsCount: 0, ratingsCount: 0, averageRating: '0.0' };
        var ratings = [];
        var recentMedicines = [];
        var recentOffers = [];

        if (activeTab === 'overview') {
            var pharmId = pharmacy._id;

            var results = await Promise.all([
                PhMedicine.countDocuments({ pharmacy: pharmId }),
                Offers.countDocuments({ pharmacy: pharmId, isActive: true }),
                Offers.countDocuments({ pharmacy: pharmId }),
                Tips.countDocuments({ pharmacy: pharmId }),
                PharmacyRating.find({ pharmacy: pharmId }).populate('user', 'userName email').sort({ createdAt: -1 }).lean(),
                PhMedicine.find({ pharmacy: pharmId }).populate('medisenc').sort({ createdAt: -1 }).limit(5).lean(),
                Offers.find({ pharmacy: pharmId }).sort({ isActive: -1, createdAt: -1 }).limit(5).lean()
            ]);

            var medicinesCount = results[0];
            var activeOffersCount = results[1];
            var totalOffersCount = results[2];
            var tipsCount = results[3];
            var allRatings = results[4];
            recentMedicines = results[5];
            recentOffers = results[6];

            var ratingsCount = allRatings.length;
            var averageRating = ratingsCount > 0
                ? (allRatings.reduce(function (sum, r) { return sum + (r.rating || 0); }, 0) / ratingsCount).toFixed(1)
                : '0.0';

            stats = {
                medicinesCount: medicinesCount,
                activeOffersCount: activeOffersCount,
                totalOffersCount: totalOffersCount,
                tipsCount: tipsCount,
                ratingsCount: ratingsCount,
                averageRating: averageRating
            };
            ratings = allRatings;
        }

        res.render('pharmacyDashbord/home_dashbord', {
            pharmacy: pharmacyData,
            page: activeTab === 'settings' ? 'الإعدادات' : 'الصفحة الرئيسية',
            activeTab: activeTab,
            message: message,
            stats: stats,
            ratings: ratings,
            recentMedicines: recentMedicines,
            recentOffers: recentOffers,
            loc: loc
        });

    } catch (error) {
        console.error('Dashboard Error:', error);
        return res.status(500).send('حدث خطأ أثناء تحميل لوحة التحكم');
    }
});

router.post('/pharmacy_dashbord/:id/settings', isAuth, async (req, res) => {
    try {
        const pharmacy = await Pharmacy.findById(req.params.id);
        if (!pharmacy) {
            return res.status(404).send('الصيدلية غير موجودة');
        }

        const {
            pharmName,
            owner,
            phone,
            address,
            detailedAddress,
            city,
            license,
            facebook,
            instagram,
            whatsapp,
            website,
            workStart,
            workEnd,
            femalePharmacistHours,
            femaleStart,
            femaleEnd,
            malePharmacistHours,
            maleStart,
            maleEnd,
            userNotes,
            latitude,
            longitude
        } = req.body;

        pharmacy.pharmName = pharmName || pharmacy.pharmName;
        pharmacy.owner = owner || pharmacy.owner;
        pharmacy.phone = phone || pharmacy.phone;
        pharmacy.address = address || pharmacy.address;
        pharmacy.detailedAddress = detailedAddress !== undefined ? detailedAddress.trim() : (pharmacy.detailedAddress || '');
        pharmacy.city = city || pharmacy.city;
        pharmacy.license = license || pharmacy.license;
        pharmacy.userNotes = userNotes !== undefined ? userNotes.trim() : (pharmacy.userNotes || '');

        // Main work hours
        const selectedWorkHours = workStart && workEnd
            ? workStart + ' - ' + workEnd
            : pharmacy.workHours || '8:00 AM - 6:00 PM';
        pharmacy.workHours = normalizeWorkHours(selectedWorkHours);

        // Female Pharmacist Work Hours
        if (femaleStart && femaleEnd) {
            pharmacy.femalePharmacistHours = normalizeWorkHours(femaleStart + ' - ' + femaleEnd);
        } else if (femalePharmacistHours !== undefined) {
            pharmacy.femalePharmacistHours = femalePharmacistHours.trim();
        }

        // Male Pharmacist Work Hours
        if (maleStart && maleEnd) {
            pharmacy.malePharmacistHours = normalizeWorkHours(maleStart + ' - ' + maleEnd);
        } else if (malePharmacistHours !== undefined) {
            pharmacy.malePharmacistHours = malePharmacistHours.trim();
        }

        pharmacy.socialLinks = {
            facebook: facebook || '',
            instagram: instagram || '',
            whatsapp: whatsapp || '',
            website: website || ''
        };

        if (latitude !== undefined && latitude !== null && String(latitude).trim() !== '' &&
            longitude !== undefined && longitude !== null && String(longitude).trim() !== '') {
            const lat = Number(latitude);
            const lng = Number(longitude);
            if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
                pharmacy.location = {
                    type: 'Point',
                    coordinates: [lng, lat]
                };
            }
        }

        req.session.pharmName = pharmacy.pharmName;
        await pharmacy.save();

        return res.redirect('/pharmacy_dashbord/' + req.params.id + '?tab=settings&status=success');
    } catch (error) {
        console.error(error);
        return res.redirect('/pharmacy_dashbord/' + req.params.id + '?tab=settings&status=error');
    }
});

// حذف تقييم/تعليق من قبل الصيدلية
router.post('/pharmacy_dashbord/:id/ratings/:ratingId/delete', isAuth, async (req, res) => {
    try {
        var id = req.params.id;
        var ratingId = req.params.ratingId;

        // التأكد من أن الصيدلية المسجلة هي صاحبة الداشبورد
        if (req.session.pharmId && req.session.pharmId.toString() !== id.toString()) {
            return res.status(403).json({ success: false, msg: 'غير مصرح لك بإدارة تقييمات هذه الصيدلية.' });
        }

        var rating = await PharmacyRating.findOne({ _id: ratingId, pharmacy: id });
        if (!rating) {
            return res.status(404).json({ success: false, msg: 'التقييم غير موجود أو تم حذفه مسبقاً.' });
        }

        await PharmacyRating.findByIdAndDelete(ratingId);

        var isAjax = req.xhr || (req.headers.accept && req.headers.accept.indexOf('json') > -1);
        if (isAjax) {
            return res.json({ success: true, msg: 'تم حذف التقييم والتعليق بنجاح.' });
        }

        return res.redirect('/pharmacy_dashbord/' + id + '?tab=overview&status=review_deleted');
    } catch (error) {
        console.error('Delete rating error:', error);
        var isAjaxErr = req.xhr || (req.headers.accept && req.headers.accept.indexOf('json') > -1);
        if (isAjaxErr) {
            return res.status(500).json({ success: false, msg: 'حدث خطأ أثناء محاولة حذف التقييم.' });
        }
        return res.redirect('/pharmacy_dashbord/' + req.params.id + '?tab=overview&status=error');
    }
});

module.exports = router;