const express = require('express');
const router = express.Router();

const isAdmin = require('../../middleware/isAdmin');
const adminController = require('../../controllers/admin/admin.controller');


// الصفحة الرئيسية للأدمن
router.get(
    '/dashboard',
    isAdmin,
    adminController.dashboard
);


// طلبات الصيدليات
router.get(
    '/pharmacy-requests',
    isAdmin,
    adminController.pharmacyRequests
);

// قائمة الأدوية في قاعدة البيانات
router.get(
    '/medicines',
    isAdmin,
    adminController.medicinesList
);

router.get(
    '/medicines/export/excel',
    isAdmin,
    adminController.exportMedicinesExcel
);

router.get(
    '/medicines/export/pdf',
    isAdmin,
    adminController.exportMedicinesPdf
);


// قبول الصيدلية
router.patch(
    '/pharmacy-requests/:id/approve',
    isAdmin,
    adminController.approvePharmacy
);


// رفض الصيدلية
router.patch(
    '/pharmacy-requests/:id/reject',
    isAdmin,
    adminController.rejectPharmacy
);


module.exports = router;