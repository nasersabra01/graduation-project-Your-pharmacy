const express = require('express');
const router = express.Router();

const offersControler = require('../../controllers/pharmacyDashbord/offers.controler');
const { isAuth } = require('../../middleware/auth');
const notificationCounter = require('../../middleware/medStataus');

// صفحة قائمة العروض
router.get(
    '/offers_home/:id',
    isAuth,
    notificationCounter,
    offersControler.offersHome
);

// صفحة إضافة عرض
router.get(
    '/add_offer/:pharmacyId',
    isAuth,
    notificationCounter,
    offersControler.addOfferPage
);

// حفظ العرض الجديد (تمرير pharmacyId + medicineId في المسار)
router.post(
    '/add_offer/:pharmacyId/:medicineId',
    isAuth,
    notificationCounter,
    offersControler.addOffer
);

// صفحة تعديل العرض
router.get(
    '/edit_offer/:pharmacyId/:offerId',
    isAuth,
    notificationCounter,
    offersControler.editOfferPage
);

// حفظ تعديل العرض
router.post(
    '/edit_offer/:pharmacyId/:offerId',
    isAuth,
    notificationCounter,
    offersControler.editOffer
);

// إيقاف / تفعيل العرض
router.post(
    '/toggle_offer/:pharmacyId/:offerId',
    isAuth,
    offersControler.toggleOffer
);

// حذف العرض
router.delete(
    '/delete_offer/:pharmacyId/:offerId',
    isAuth,
    offersControler.deleteOffer
);

module.exports = router;