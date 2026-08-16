const express = require('express');
const router = express.Router();

const isAdmin = require('../../middleware/isAdmin');
const pharmaciesController = require('../../controllers/admin/pharmacies.controller');


// جميع الصيدليات
router.get(
    '/pharmacies',
    isAdmin,
    pharmaciesController.getPharmacies
);


// تفاصيل صيدلية
router.get(
    '/pharmacies/:id',
    isAdmin,
    pharmaciesController.getPharmacyDetails
);

router.get(
    '/pharmacies/:id/details',
    isAdmin,
    pharmaciesController.getPharmacyDetailsPage
);

// التحقق من صحة الترخيص والصيدلية
router.get(
    '/pharmacies/:id/verify-license',
    isAdmin,
    pharmaciesController.verifyPharmacyLicense
);

// طلبات الصيدليات المعلقة
router.get(
    '/pharmacy-requests',
    pharmaciesController.getPendingPharmacies
);


// قبول طلب
router.patch(
    '/pharmacy-requests/:id/approve',
    pharmaciesController.approvePharmacy
);


// رفض طلب
router.patch(
    '/pharmacy-requests/:id/reject',
    pharmaciesController.rejectPharmacy
);


// تغيير الحالة بشكل عام
router.patch(
    '/pharmacies/:id/status',
    pharmaciesController.updatePharmacyStatus
);


// حذف صيدلية
router.delete(
    '/pharmacies/:id',
    pharmaciesController.deletePharmacy
);


module.exports = router;