const Pharmacy = require('../../models/pharmacy.model');
const User = require('../../models/user.model');
const Medisenc = require('../../models/Medisenc.model');
const ExcelJS = require('exceljs');


// ============================
// Admin Dashboard
// ============================

const dashboard = async (req, res) => {

    try {

        // ============================
        // Statistics
        // ============================

        const totalPharmacies =
            await Pharmacy.countDocuments();

        const approvedPharmacies =
            await Pharmacy.countDocuments({
                status: 'approved'
            });

        const pendingPharmacies =
            await Pharmacy.countDocuments({
                status: 'pending'
            });

        const rejectedPharmacies =
            await Pharmacy.countDocuments({
                status: 'rejected'
            });


        const totalUsers =
            await User.countDocuments({
                role: 'مستخدم'
            });


        const totalPharmacists =
            await User.countDocuments({
                role: 'صيدلي'
            });


        // ============================
        // Latest Pharmacy Requests
        // ============================

        const latestRequests =
            await Pharmacy
                .find({ status: 'pending' })
                .sort({ createdAt: -1 })
                .limit(5);


        // ============================
        // Render
        // ============================

        res.render('admin/dashboard', {

            page: 'adminDashboard',

            stats: {

                totalPharmacies,

                approvedPharmacies,

                pendingPharmacies,

                rejectedPharmacies,

                totalUsers,

                totalPharmacists

            },

            latestRequests

        });


    } catch (error) {

        console.error(
            'Admin dashboard error:',
            error
        );

        res.status(500).send(
            'حدث خطأ أثناء تحميل لوحة التحكم.'
        );

    }

};


// ============================
// Pharmacy Requests
// ============================

const pharmacyRequests = async (req, res) => {

    try {

        const pharmacies =
            await Pharmacy
                .find({ status: 'pending' })
                .sort({ createdAt: -1 });


        const totalPharmacies = await Pharmacy.countDocuments();
        const approvedPharmacies = await Pharmacy.countDocuments({ status: 'approved' });
        const pendingPharmacies = await Pharmacy.countDocuments({ status: 'pending' });
        const rejectedPharmacies = await Pharmacy.countDocuments({ status: 'rejected' });
        const totalUsers = await User.countDocuments({ role: 'مستخدم' });

        res.render(
            'admin/pharmacyRequests',
            {
                page: 'pharmacyRequests',
                pharmacies,
                stats: {
                    totalPharmacies,
                    approvedPharmacies,
                    pendingPharmacies,
                    rejectedPharmacies,
                    totalUsers
                },
                user: req.user || null
            }
        );


    } catch (error) {

        console.error(error);

        res.status(500).send(
            'حدث خطأ أثناء جلب طلبات الصيدليات.'
        );

    }

};

const medicinesList = async (req, res) => {
    try {
        const searchTerm = (req.query.q || '').trim();
        const query = {};

        if (searchTerm) {
            const regex = new RegExp(searchTerm, 'i');
            query.$or = [
                { medName_ar: regex },
                { medName_en: regex },
                { active_ingredient: regex },
                { category: regex }
            ];
        }

        const medicines = await Medisenc.find(query).sort({ createdAt: -1 }).lean();

        res.render('admin/medicines', {
            page: 'adminMedicines',
            medicines,
            searchTerm,
            stats: {
                totalPharmacies: await Pharmacy.countDocuments(),
                pendingPharmacies: await Pharmacy.countDocuments({ status: 'pending' }),
                approvedPharmacies: await Pharmacy.countDocuments({ status: 'approved' })
            }
        });
    } catch (error) {
        console.error('Admin medicines list error:', error);
        res.status(500).send('حدث خطأ أثناء جلب قائمة الأدوية.');
    }
};

const exportMedicinesExcel = async (req, res) => {
    try {
        const medicines = await Medisenc.find({}).sort({ createdAt: -1 }).lean();
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('الأدوية');

        worksheet.columns = [
            { header: 'اسم الدواء عربي', key: 'medName_ar', width: 24 },
            { header: 'اسم الدواء إنجليزي', key: 'medName_en', width: 22 },
            { header: 'المادة الفعالة', key: 'active_ingredient', width: 22 },
            { header: 'الفئة', key: 'category', width: 20 },
            { header: 'الشكل', key: 'med_form', width: 16 },
            { header: 'التركيز', key: 'concentration', width: 12 },
            { header: 'الوحدة', key: 'mg', width: 12 },
            { header: 'البلد', key: 'origin_country', width: 16 },
            { header: 'الحاجة لوصفة', key: 'need_prescription', width: 18 },
            { header: 'تاريخ الإنشاء', key: 'createdAt', width: 18 }
        ];

        medicines.forEach(medicine => {
            worksheet.addRow({
                medName_ar: medicine.medName_ar || '',
                medName_en: medicine.medName_en || '',
                active_ingredient: medicine.active_ingredient || '',
                category: medicine.category || '',
                med_form: medicine.med_form || '',
                concentration: medicine.concentration || '',
                mg: medicine.mg || '',
                origin_country: medicine.origin_country || '',
                need_prescription: medicine.need_prescription ? 'نعم' : 'لا',
                createdAt: medicine.createdAt ? new Date(medicine.createdAt).toLocaleDateString('ar-EG') : ''
            });
        });

        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).alignment = { horizontal: 'center', vertical: 'middle' };

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="all-medicines.xlsx"');

        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error('Export medicines excel error:', error);
        res.status(500).send('حدث خطأ أثناء تصدير ملف Excel.');
    }
};

const exportMedicinesPdf = async (req, res) => {
    try {
        const medicines = await Medisenc.find({}).sort({ createdAt: -1 }).lean();
        res.render('admin/medicinePdf', { medicines });
    } catch (error) {
        console.error('Export medicines pdf error:', error);
        res.status(500).send('حدث خطأ أثناء تجهيز ملف PDF.');
    }
};


// ============================
// Approve Pharmacy
// ============================

const approvePharmacy = async (req, res) => {

    try {

        const pharmacy =
            await Pharmacy.findById(req.params.id);


        if (!pharmacy) {

            return res.status(404).json({

                success: false,

                msg: 'الصيدلية غير موجودة.'

            });

        }


        pharmacy.status = 'approved';

        await pharmacy.save();


        return res.json({

            success: true,

            msg: 'تم قبول الصيدلية بنجاح.'

        });


    } catch (error) {

        console.error(error);

        return res.status(500).json({

            success: false,

            msg: 'حدث خطأ أثناء قبول الصيدلية.'

        });

    }

};


// ============================
// Reject Pharmacy
// ============================

const rejectPharmacy = async (req, res) => {

    try {

        const pharmacy =
            await Pharmacy.findById(req.params.id);


        if (!pharmacy) {

            return res.status(404).json({

                success: false,

                msg: 'الصيدلية غير موجودة.'

            });

        }


        pharmacy.status = 'rejected';

        await pharmacy.save();


        return res.json({

            success: true,

            msg: 'تم رفض طلب الصيدلية.'

        });


    } catch (error) {

        console.error(error);

        return res.status(500).json({

            success: false,

            msg: 'حدث خطأ أثناء رفض الصيدلية.'

        });

    }

};


const getPendingPharmacies = async (req, res) => {
    try {

        const pharmacies = await Pharmacy
            .find({ status: 'pending' })
            .select('-password')
            .sort({ createdAt: -1 });

        res.render('admin/pharmacyRequests', {
            pharmacies,
            page: 'pharmacyRequests'
        });

    } catch (error) {

        console.error(error);

        res.status(500).send(
            'حدث خطأ أثناء جلب طلبات الصيدليات'
        );
    }
};

module.exports = {

    dashboard,

    pharmacyRequests,

    medicinesList,

    exportMedicinesExcel,

    exportMedicinesPdf,

    approvePharmacy,

    rejectPharmacy,

    getPendingPharmacies

};