const License = require('../../models/License.model');
const Pharmacy = require('../../models/pharmacy.model');
const User = require('../../models/user.model');
const ExcelJS = require('exceljs');

// Helper to normalize cell values to trimmed string
const getCellValue = (cell) => {
    if (cell === null || cell === undefined) return '';
    if (typeof cell === 'object') {
        if (cell.text !== undefined) return String(cell.text).trim();
        if (cell.result !== undefined) return String(cell.result).trim();
        if (cell.richText) return cell.richText.map(t => t.text).join('').trim();
    }
    return String(cell).trim();
};

// ============================
// Render Licenses Page
// ============================
const getLicensesPage = async (req, res) => {
    try {
        const pageNum = Math.max(1, parseInt(req.query.p) || 1);
        const limit = Math.min(100, Math.max(10, parseInt(req.query.limit) || 25));
        const search = (req.query.search || req.query.q || '').trim();
        const cityFilter = (req.query.city || '').trim();
        const statusFilter = (req.query.status || '').trim().toLowerCase();

        const query = {};

        if (search) {
            const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            query.$or = [
                { pharmacyName: regex },
                { licenseNumber: regex },
                { ownerName: regex },
                { phone: regex },
                { address: regex }
            ];
        }

        if (cityFilter) {
            query.city = cityFilter;
        }

        if (statusFilter && ['active', 'expired'].includes(statusFilter)) {
            query.status = statusFilter;
        }

        const totalFiltered = await License.countDocuments(query);
        const totalPages = Math.ceil(totalFiltered / limit) || 1;
        const currentPage = Math.min(pageNum, totalPages);
        const skip = (currentPage - 1) * limit;

        const licenses = await License.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

        // Overall stats
        const [totalCount, activeCount, expiredCount, distinctCities] = await Promise.all([
            License.countDocuments(),
            License.countDocuments({ status: 'active' }),
            License.countDocuments({ status: 'expired' }),
            License.distinct('city')
        ]);

        const cities = distinctCities.filter(Boolean).sort();

        // Stats for sidebar notification badges
        const stats = {
            totalLicenses: totalCount,
            activeLicenses: activeCount,
            expiredLicenses: expiredCount,
            totalPharmacies: await Pharmacy.countDocuments(),
            pendingPharmacies: await Pharmacy.countDocuments({ status: 'pending' }),
            approvedPharmacies: await Pharmacy.countDocuments({ status: 'approved' }),
            totalUsers: await User.countDocuments()
        };

        res.render('admin/licenses', {
            page: 'adminLicenses',
            licenses,
            stats,
            cities,
            filters: {
                search,
                city: cityFilter,
                status: statusFilter
            },
            pagination: {
                currentPage,
                totalPages,
                totalRecords: totalFiltered,
                limit,
                hasNext: currentPage < totalPages,
                hasPrev: currentPage > 1
            }
        });
    } catch (error) {
        console.error('Error loading licenses page:', error);
        res.status(500).send('حدث خطأ أثناء تحميل صفحة التراخيص.');
    }
};

// ============================
// Import Licenses from Excel
// ============================
const importLicensesExcel = async (req, res) => {
    try {
        if (!req.file || !req.file.buffer) {
            return res.status(400).json({
                success: false,
                msg: 'يرجى اختيار ملف Excel (.xlsx أو .xls) صالح.'
            });
        }

        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(req.file.buffer);

        const worksheet = workbook.worksheets[0];
        if (!worksheet) {
            return res.status(400).json({
                success: false,
                msg: 'الملف لا يحتوي على أي ورقة عمل (Worksheet).'
            });
        }

        // Identify header columns
        let headerRowIndex = 1;
        let colMap = {};

        // Search for header row in the first 5 rows
        for (let r = 1; r <= Math.min(5, worksheet.rowCount); r++) {
            const row = worksheet.getRow(r);
            const headers = {};
            row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
                const val = getCellValue(cell.value).toLowerCase().replace(/[\s_-]+/g, '');
                headers[colNumber] = val;
            });

            // Check if this row contains key columns
            const values = Object.values(headers);
            const hasPharmacy = values.some(v => v.includes('pharmacy') || v.includes('صيدلية'));
            const hasLicense = values.some(v => v.includes('license') || v.includes('ترخيص'));

            if (hasPharmacy || hasLicense) {
                headerRowIndex = r;
                // Map column numbers to field names
                for (const [colNum, headerVal] of Object.entries(headers)) {
                    if (headerVal.includes('pharmacyname') || headerVal.includes('اسمصيدلية') || headerVal.includes('اسم_الصيدلية') || headerVal === 'pharmacy') {
                        colMap.pharmacyName = parseInt(colNum);
                    } else if (headerVal.includes('licensenumber') || headerVal.includes('رقمالترخيص') || headerVal.includes('رقم_الترخيص') || headerVal === 'license' || headerVal.includes('رقمترخيص')) {
                        colMap.licenseNumber = parseInt(colNum);
                    } else if (headerVal.includes('ownername') || headerVal.includes('مالك') || headerVal.includes('صاحبالصيدلية') || headerVal === 'owner') {
                        colMap.ownerName = parseInt(colNum);
                    } else if (headerVal.includes('phone') || headerVal.includes('هاتف') || headerVal.includes('جوال') || headerVal.includes('موبايل')) {
                        colMap.phone = parseInt(colNum);
                    } else if (headerVal.includes('city') || headerVal.includes('مدينة') || headerVal.includes('المحافظة')) {
                        colMap.city = parseInt(colNum);
                    } else if (headerVal.includes('address') || headerVal.includes('عنوان') || headerVal.includes('موقع')) {
                        colMap.address = parseInt(colNum);
                    } else if (headerVal.includes('status') || headerVal.includes('حالة') || headerVal.includes('الحالة')) {
                        colMap.status = parseInt(colNum);
                    }
                }
                break;
            }
        }

        // Fallback default column order if headers weren't named (A=1, B=2, C=3, D=4, E=5, F=6, G=7)
        if (!colMap.pharmacyName) colMap.pharmacyName = 1;
        if (!colMap.licenseNumber) colMap.licenseNumber = 2;
        if (!colMap.ownerName) colMap.ownerName = 3;
        if (!colMap.phone) colMap.phone = 4;
        if (!colMap.city) colMap.city = 5;
        if (!colMap.address) colMap.address = 6;
        if (!colMap.status) colMap.status = 7;

        const operations = [];
        let validRows = 0;
        let skippedRows = 0;

        worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
            if (rowNumber <= headerRowIndex) return; // Skip header

            const pharmacyName = getCellValue(row.getCell(colMap.pharmacyName).value);
            const licenseNumber = getCellValue(row.getCell(colMap.licenseNumber).value);
            const ownerName = getCellValue(row.getCell(colMap.ownerName).value);
            const phone = getCellValue(row.getCell(colMap.phone).value);
            const city = getCellValue(row.getCell(colMap.city).value);
            const address = getCellValue(row.getCell(colMap.address).value);
            let rawStatus = getCellValue(row.getCell(colMap.status).value).toLowerCase();

            // Must have at least a pharmacy name or license number
            if (!pharmacyName && !licenseNumber) {
                skippedRows++;
                return;
            }

            // Standardize status: 'active' or 'expired'
            let status = 'active';
            if (rawStatus === 'expired' || rawStatus === 'منتهي' || rawStatus === 'غير فعال' || rawStatus === 'موقوف' || rawStatus === 'inactive') {
                status = 'expired';
            } else if (rawStatus === 'active' || rawStatus === 'ساري' || rawStatus === 'فعال' || rawStatus === 'نشط' || rawStatus === 'مفعل') {
                status = 'active';
            }

            const doc = {
                pharmacyName: pharmacyName || `صيدلية ترخيص ${licenseNumber}`,
                licenseNumber: licenseNumber || `LIC-${Date.now()}-${rowNumber}`,
                ownerName,
                phone,
                city,
                address,
                status
            };

            operations.push({
                updateOne: {
                    filter: { licenseNumber: doc.licenseNumber },
                    update: { $set: doc },
                    upsert: true
                }
            });

            validRows++;
        });

        if (operations.length === 0) {
            return res.status(400).json({
                success: false,
                msg: 'لم يتم العثور على أي بيانات صالحة للاستيراد في الملف.'
            });
        }

        // Execute bulkWrite in chunks of 1000 for high performance & scalability
        const chunkSize = 1000;
        let upsertedCount = 0;
        let modifiedCount = 0;

        for (let i = 0; i < operations.length; i += chunkSize) {
            const chunk = operations.slice(i, i + chunkSize);
            const result = await License.bulkWrite(chunk, { ordered: false });
            upsertedCount += result.upsertedCount || 0;
            modifiedCount += result.modifiedCount || 0;
        }

        return res.json({
            success: true,
            msg: `تم استيراد ومعالجة ${validRows} سجلاً بنجاح.`,
            stats: {
                totalProcessed: validRows,
                inserted: upsertedCount,
                updated: modifiedCount,
                skipped: skippedRows
            }
        });

    } catch (error) {
        console.error('Error importing licenses Excel:', error);
        return res.status(500).json({
            success: false,
            msg: 'حدث خطأ أثناء قراءة ومعالجة ملف Excel: ' + (error.message || '')
        });
    }
};

// ============================
// Download Sample Excel Template
// ============================
const downloadSampleTemplate = async (req, res) => {
    try {
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('pharmacy_licenses');

        worksheet.columns = [
            { header: 'pharmacyName', key: 'pharmacyName', width: 25 },
            { header: 'licenseNumber', key: 'licenseNumber', width: 20 },
            { header: 'ownerName', key: 'ownerName', width: 22 },
            { header: 'phone', key: 'phone', width: 18 },
            { header: 'city', key: 'city', width: 18 },
            { header: 'address', key: 'address', width: 30 },
            { header: 'status', key: 'status', width: 15 }
        ];

        // Sample rows matching user's spreadsheet screenshot
        const sampleRows = [
            { pharmacyName: 'صيدلية الصفاء 1', licenseNumber: 'LIC-000001', ownerName: 'طارق عبدالله', phone: '0592721960', city: 'رفح', address: 'شارع القدس - رفح', status: 'expired' },
            { pharmacyName: 'صيدلية الكرامة 2', licenseNumber: 'LIC-000002', ownerName: 'فادي عبدالله', phone: '0598400346', city: 'بيت لاهيا', address: 'الشارع الرئيسي - بيت لاهيا', status: 'active' },
            { pharmacyName: 'صيدلية الأمل 3', licenseNumber: 'LIC-000003', ownerName: 'عمر محمود', phone: '0598543956', city: 'رفح', address: 'الشارع الرئيسي - رفح', status: 'active' },
            { pharmacyName: 'صيدلية الرحمة 4', licenseNumber: 'LIC-000004', ownerName: 'يوسف سعيد', phone: '0596832730', city: 'جباليا', address: 'شارع الوحدة - جباليا', status: 'active' },
            { pharmacyName: 'صيدلية الشفاء 6', licenseNumber: 'LIC-000006', ownerName: 'فادي محمود', phone: '0597188185', city: 'خانيونس', address: 'شارع الوحدة - خانيونس', status: 'active' },
            { pharmacyName: 'صيدلية النور 9', licenseNumber: 'LIC-000009', ownerName: 'فادي حسن', phone: '0591820199', city: 'غزة', address: 'شارع صلاح الدين - غزة', status: 'active' }
        ];

        sampleRows.forEach(row => worksheet.addRow(row));

        // Styling header
        const headerRow = worksheet.getRow(1);
        headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        headerRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF0F766E' }
        };
        headerRow.alignment = { horizontal: 'center', vertical: 'middle' };

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="pharmacy_licenses_template.xlsx"');

        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error('Error generating sample template:', error);
        res.status(500).send('حدث خطأ أثناء تحميل النموذج.');
    }
};

// ============================
// Export All Licenses to Excel
// ============================
const exportLicensesExcel = async (req, res) => {
    try {
        const search = (req.query.search || '').trim();
        const cityFilter = (req.query.city || '').trim();
        const statusFilter = (req.query.status || '').trim();

        const query = {};
        if (search) {
            const regex = new RegExp(search, 'i');
            query.$or = [
                { pharmacyName: regex },
                { licenseNumber: regex },
                { ownerName: regex },
                { phone: regex },
                { address: regex }
            ];
        }
        if (cityFilter) query.city = cityFilter;
        if (statusFilter) query.status = statusFilter;

        const licenses = await License.find(query).sort({ createdAt: -1 }).lean();

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('التراخيص');

        worksheet.columns = [
            { header: 'pharmacyName', key: 'pharmacyName', width: 25 },
            { header: 'licenseNumber', key: 'licenseNumber', width: 20 },
            { header: 'ownerName', key: 'ownerName', width: 22 },
            { header: 'phone', key: 'phone', width: 18 },
            { header: 'city', key: 'city', width: 18 },
            { header: 'address', key: 'address', width: 30 },
            { header: 'status', key: 'status', width: 15 }
        ];

        licenses.forEach(lic => {
            worksheet.addRow({
                pharmacyName: lic.pharmacyName || '',
                licenseNumber: lic.licenseNumber || '',
                ownerName: lic.ownerName || '',
                phone: lic.phone || '',
                city: lic.city || '',
                address: lic.address || '',
                status: lic.status || 'active'
            });
        });

        const headerRow = worksheet.getRow(1);
        headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        headerRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF0F766E' }
        };
        headerRow.alignment = { horizontal: 'center', vertical: 'middle' };

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="pharmacy_licenses_export.xlsx"');

        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error('Error exporting licenses Excel:', error);
        res.status(500).send('حدث خطأ أثناء تصدير ملف Excel.');
    }
};

// ============================
// Update License Status (Toggle Active/Expired)
// ============================
const updateLicenseStatus = async (req, res) => {
    try {
        const { status } = req.body;
        if (!['active', 'expired'].includes(status)) {
            return res.status(400).json({ success: false, msg: 'الحالة غير صالحة.' });
        }

        const license = await License.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );

        if (!license) {
            return res.status(404).json({ success: false, msg: 'الترخيص غير موجود.' });
        }

        return res.json({ success: true, msg: 'تم تحديث حالة الترخيص بنجاح.', license });
    } catch (error) {
        console.error('Error updating license status:', error);
        return res.status(500).json({ success: false, msg: 'حدث خطأ أثناء التحديث.' });
    }
};

// ============================
// Delete Single License
// ============================
const deleteLicense = async (req, res) => {
    try {
        const license = await License.findByIdAndDelete(req.params.id);
        if (!license) {
            return res.status(404).json({ success: false, msg: 'الترخيص غير موجود.' });
        }
        return res.json({ success: true, msg: 'تم حذف الترخيص بنجاح.' });
    } catch (error) {
        console.error('Error deleting license:', error);
        return res.status(500).json({ success: false, msg: 'حدث خطأ أثناء الحذف.' });
    }
};

// ============================
// Clear All Licenses
// ============================
const clearAllLicenses = async (req, res) => {
    try {
        const result = await License.deleteMany({});
        return res.json({
            success: true,
            msg: `تم حذف جميع التراخيص (${result.deletedCount} ترخيص) بنجاح.`
        });
    } catch (error) {
        console.error('Error clearing licenses:', error);
        return res.status(500).json({ success: false, msg: 'حدث خطأ أثناء مسح التراخيص.' });
    }
};

module.exports = {
    getLicensesPage,
    importLicensesExcel,
    downloadSampleTemplate,
    exportLicensesExcel,
    updateLicenseStatus,
    deleteLicense,
    clearAllLicenses
};
