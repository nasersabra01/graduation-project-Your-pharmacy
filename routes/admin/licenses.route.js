const express = require('express');
const router = express.Router();
const multer = require('multer');

const isAdmin = require('../../middleware/isAdmin');
const licensesController = require('../../controllers/admin/licenses.controller');

// Configure multer for memory storage (max 15MB for large Excel files)
const storage = multer.memoryStorage();
const upload = multer({
    storage,
    limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
    fileFilter: (req, file, cb) => {
        const allowedExtensions = ['.xlsx', '.xls', '.csv'];
        const ext = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
        if (allowedExtensions.includes(ext) || file.mimetype.includes('spreadsheet') || file.mimetype.includes('excel') || file.mimetype.includes('csv')) {
            cb(null, true);
        } else {
            cb(new Error('يسمح فقط بملفات Excel (.xlsx, .xls) أو CSV'));
        }
    }
});

// View licenses page
router.get('/licenses', isAdmin, licensesController.getLicensesPage);

// Import Excel
router.post('/licenses/import', isAdmin, (req, res, next) => {
    upload.single('excelFile')(req, res, (err) => {
        if (err) {
            return res.status(400).json({ success: false, msg: err.message || 'خطأ في تحميل الملف' });
        }
        next();
    });
}, licensesController.importLicensesExcel);

// Download Sample Template
router.get('/licenses/sample', isAdmin, licensesController.downloadSampleTemplate);

// Export to Excel
router.get('/licenses/export', isAdmin, licensesController.exportLicensesExcel);

// Update Status
router.patch('/licenses/:id/status', isAdmin, licensesController.updateLicenseStatus);

// Delete single license
router.delete('/licenses/:id', isAdmin, licensesController.deleteLicense);

// Clear all licenses
router.delete('/licenses/clear/all', isAdmin, licensesController.clearAllLicenses);

module.exports = router;
