const Pharmacy = require('../../models/pharmacy.model');
const User = require('../../models/user.model');
const License = require('../../models/License.model');

// Helper to normalize Arabic text for comparison
const normalizeArabic = (str) => {
    if (!str) return '';
    return str
        .toString()
        .toLowerCase()
        .replace(/صيدلية|صيدليه/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ى/g, 'ي')
        .replace(/[\u064B-\u065F]/g, '')
        .replace(/[\s\-_]+/g, '')
        .trim();
};


// ========================================
// عرض جميع الصيدليات
// ========================================

const getPharmacies = async (req, res) => {

    try {

        const search = req.query.search || '';
        const rawStatus = req.query.status || 'approved';
        const status = ['pending', 'approved', 'rejected'].includes(rawStatus) ? rawStatus : 'approved';

        let query = { status: 'approved' };

        // البحث
        if (search.trim() !== '') {

            query.$or = [
                {
                    pharmName: {
                        $regex: search,
                        $options: 'i'
                    }
                },
                {
                    owner: {
                        $regex: search,
                        $options: 'i'
                    }
                },
                {
                    email: {
                        $regex: search,
                        $options: 'i'
                    }
                },
                {
                    phone: {
                        $regex: search,
                        $options: 'i'
                    }
                }
            ];

        }


        // فلترة الحالة
        // الصفحة مخصصة فقط للصيدليات المقبولة، بحيث يظهر في صفحة الصيدليات فقط المنجحون المعتمدون.
        query.status = 'approved';


        // جلب الصيدليات
        const pharmacies = await Pharmacy
            .find(query)
            .select('-password')
            .sort({ createdAt: -1 });


        // الإحصائيات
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


        res.render('admin/pharmacies', {

            page: 'pharmacies',

            pharmacies,

            search,

            currentStatus: status,

            stats: {
                totalPharmacies,
                approvedPharmacies,
                pendingPharmacies,
                rejectedPharmacies
            },

            user: req.user || null

        });


    } catch (error) {

        console.error(
            'Get pharmacies error:',
            error
        );

        res.status(500).send(
            'حدث خطأ أثناء جلب الصيدليات.'
        );

    }

};


// ========================================
// تغيير حالة الصيدلية
// ========================================

const updatePharmacyStatus = async (req, res) => {

    try {

        const { status } = req.body;

        const allowedStatuses = [
            'pending',
            'approved',
            'rejected'
        ];


        if (!allowedStatuses.includes(status)) {

            return res.status(400).json({

                success: false,

                msg: 'حالة غير صحيحة.'

            });

        }


        const pharmacy =
            await Pharmacy.findById(req.params.id);


        if (!pharmacy) {

            return res.status(404).json({

                success: false,

                msg: 'الصيدلية غير موجودة.'

            });

        }


        pharmacy.status = status;

        await pharmacy.save();


        res.json({

            success: true,

            msg: 'تم تحديث حالة الصيدلية بنجاح.',

            status: pharmacy.status

        });


    } catch (error) {

        console.error(
            'Update pharmacy status error:',
            error
        );

        res.status(500).json({

            success: false,

            msg: 'حدث خطأ أثناء تحديث الحالة.'

        });

    }

};


// ========================================
// حذف الصيدلية
// ========================================

const deletePharmacy = async (req, res) => {

    try {

        const pharmacy =
            await Pharmacy.findById(req.params.id);


        if (!pharmacy) {

            return res.status(404).json({

                success: false,

                msg: 'الصيدلية غير موجودة.'

            });

        }


        await Pharmacy.findByIdAndDelete(
            req.params.id
        );


        res.json({

            success: true,

            msg: 'تم حذف الصيدلية بنجاح.'

        });


    } catch (error) {

        console.error(
            'Delete pharmacy error:',
            error
        );

        res.status(500).json({

            success: false,

            msg: 'حدث خطأ أثناء حذف الصيدلية.'

        });

    }

};

const getPharmacyDetails = async (req, res) => {
    try {
        const pharmacy = await Pharmacy
            .findById(req.params.id)
            .select('-password');

        if (!pharmacy) {
            return res.status(404).json({
                success: false,
                msg: 'الصيدلية غير موجودة.'
            });
        }

        res.json({
            success: true,
            pharmacy
        });

    } catch (error) {
        console.error('Get pharmacy details error:', error);

        res.status(500).json({
            success: false,
            msg: 'حدث خطأ أثناء جلب تفاصيل الصيدلية.'
        });
    }
};

const getPharmacyDetailsPage = async (req, res) => {
    try {
        const pharmacy = await Pharmacy
            .findById(req.params.id)
            .select('-password');

        if (!pharmacy) {
            return res.status(404).send('الصيدلية غير موجودة.');
        }

        const rawLicense = (pharmacy.license || '').trim();
        let matchedLicense = null;
        let verification = {
            checked: false,
            verified: false,
            status: 'not_found',
            msg: 'لم يتم العثور على رقم الترخيص في السجلات الرسمية.',
            badgeColor: 'secondary'
        };

        if (rawLicense) {
            matchedLicense = await License.findOne({
                licenseNumber: { $regex: new RegExp(`^${rawLicense.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
            }).lean();

            if (matchedLicense) {
                const isExpired = matchedLicense.status === 'expired';
                const normPharmName = normalizeArabic(pharmacy.pharmName);
                const normLicName = normalizeArabic(matchedLicense.pharmacyName);
                const nameMatches = normPharmName.includes(normLicName) || normLicName.includes(normPharmName) || normPharmName === normLicName;
                const normOwner1 = normalizeArabic(pharmacy.owner);
                const normOwner2 = normalizeArabic(matchedLicense.ownerName);
                const ownerMatches = !normOwner2 || normOwner1.includes(normOwner2) || normOwner2.includes(normOwner1);

                if (isExpired) {
                    verification = {
                        checked: true,
                        verified: false,
                        status: 'expired',
                        msg: '⚠️ تحذير: رقم الترخيص موجود في السجلات الرسمية لكنه منتهي الصلاحية (Expired).',
                        badgeColor: 'danger',
                        nameMatches,
                        ownerMatches
                    };
                } else if (!nameMatches) {
                    verification = {
                        checked: true,
                        verified: false,
                        status: 'name_mismatch',
                        msg: `⚠️ تنبيه: الترخيص ساري ولكن اسم الصيدلية المسجل رسمياً (${matchedLicense.pharmacyName}) لا يطابق الاسم المدخل (${pharmacy.pharmName}).`,
                        badgeColor: 'warning',
                        nameMatches: false,
                        ownerMatches
                    };
                } else {
                    verification = {
                        checked: true,
                        verified: true,
                        status: 'valid',
                        msg: '✅ ترخيص معتمد وساري المفعول والاسم مطابق! الصيدلية حالتها جيدة وموثقة ويمكن قبولها وإضافتها بأمان.',
                        badgeColor: 'success',
                        nameMatches: true,
                        ownerMatches
                    };
                }
            } else {
                verification = {
                    checked: true,
                    verified: false,
                    status: 'not_found',
                    msg: `❌ رقم الترخيص (${rawLicense}) غير مدرج في قاعدة بيانات التراخيص الرسمية المستوردة.`,
                    badgeColor: 'secondary',
                    nameMatches: false,
                    ownerMatches: false
                };
            }
        }

        const totalPharmacies = await Pharmacy.countDocuments();
        const approvedPharmacies = await Pharmacy.countDocuments({ status: 'approved' });
        const pendingPharmacies = await Pharmacy.countDocuments({ status: 'pending' });
        const rejectedPharmacies = await Pharmacy.countDocuments({ status: 'rejected' });

        res.render('admin/pharmacyDetails', {
            page: 'pharmacies',
            pharmacy,
            matchedLicense,
            verification,
            user: req.user || null,
            stats: {
                totalPharmacies,
                approvedPharmacies,
                pendingPharmacies,
                rejectedPharmacies
            }
        });

    } catch (error) {
        console.error('Get pharmacy details page error:', error);
        res.status(500).send('حدث خطأ أثناء جلب تفاصيل الصيدلية.');
    }
};

const verifyPharmacyLicense = async (req, res) => {
    try {
        const pharmacy = await Pharmacy.findById(req.params.id).select('-password');
        if (!pharmacy) {
            return res.status(404).json({ success: false, msg: 'الصيدلية غير موجودة.' });
        }

        const rawLicense = (pharmacy.license || '').trim();
        if (!rawLicense) {
            return res.json({
                success: true,
                verified: false,
                status: 'missing_license',
                msg: 'الصيدلية لم تقدم رقم ترخيص.',
                pharmacy
            });
        }

        const matchedLicense = await License.findOne({
            licenseNumber: { $regex: new RegExp(`^${rawLicense.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
        }).lean();

        if (!matchedLicense) {
            return res.json({
                success: true,
                verified: false,
                status: 'not_found',
                msg: `رقم الترخيص (${rawLicense}) غير مسجل في قاعدة بيانات التراخيص الرسمية.`,
                licenseNumber: rawLicense,
                pharmacy
            });
        }

        const isExpired = matchedLicense.status === 'expired';
        const normPharmName = normalizeArabic(pharmacy.pharmName);
        const normLicName = normalizeArabic(matchedLicense.pharmacyName);
        const nameMatches = normPharmName.includes(normLicName) || normLicName.includes(normPharmName) || normPharmName === normLicName;
        const normOwner1 = normalizeArabic(pharmacy.owner);
        const normOwner2 = normalizeArabic(matchedLicense.ownerName);
        const ownerMatches = !normOwner2 || normOwner1.includes(normOwner2) || normOwner2.includes(normOwner1);

        let status = 'valid';
        let badgeColor = 'success';
        let message = '✅ ترخيص معتمد وساري المفعول والاسم مطابق! الصيدلية حالتها جيدة ويمكن قبولها وإضافتها بأمان.';

        if (isExpired) {
            status = 'expired';
            badgeColor = 'danger';
            message = '⚠️ تحذير: رقم الترخيص موجود في السجلات الرسمية لكنه منتهي الصلاحية (Expired).';
        } else if (!nameMatches) {
            status = 'name_mismatch';
            badgeColor = 'warning';
            message = `⚠️ تنبيه: الترخيص ساري ولكن الاسم المسجل رسمياً (${matchedLicense.pharmacyName}) يختلف عن الاسم المدخل (${pharmacy.pharmName}).`;
        }

        return res.json({
            success: true,
            verified: status === 'valid',
            status,
            badgeColor,
            msg: message,
            licenseData: matchedLicense,
            pharmacy,
            checks: {
                licenseExists: true,
                isActive: !isExpired,
                nameMatches,
                ownerMatches
            }
        });

    } catch (error) {
        console.error('Verify license error:', error);
        return res.status(500).json({ success: false, msg: 'حدث خطأ أثناء فحص الترخيص.' });
    }
};

const approvePharmacy = async (req, res) => {

    try {

        const pharmacy = await Pharmacy.findById(
            req.params.id
        );

        if (!pharmacy) {
            return res.status(404).json({
                success: false,
                msg: 'الصيدلية غير موجودة.'
            });
        }

        if (pharmacy.status === 'approved') {
            return res.json({
                success: false,
                msg: 'الصيدلية معتمدة بالفعل.'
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

const rejectPharmacy = async (req, res) => {

    try {

        const pharmacy = await Pharmacy.findById(
            req.params.id
        );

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
            msg: 'حدث خطأ أثناء رفض الطلب.'
        });
    }
};

// ========================================
// عرض طلبات الصيدليات المعلقة
// ========================================

const getPendingPharmacies = async (req, res) => {

    try {

        const pharmacies = await Pharmacy
            .find({
                status: { $in: ['pending', 'approved', 'rejected'] }
            })
            .select('-password')
            .sort({ createdAt: -1 });


        const totalPharmacies = await Pharmacy.countDocuments();
        const approvedPharmacies = await Pharmacy.countDocuments({ status: 'approved' });
        const pendingPharmacies = await Pharmacy.countDocuments({ status: 'pending' });
        const rejectedPharmacies = await Pharmacy.countDocuments({ status: 'rejected' });
        const totalUsers = await User.countDocuments({ role: 'مستخدم' });

        res.render('admin/pharmacyRequests', {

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

        });


    } catch (error) {

        console.error(
            'Get pending pharmacies error:',
            error
        );

        res.status(500).send(
            'حدث خطأ أثناء جلب طلبات الصيدليات.'
        );

    }

};


module.exports = {
    getPharmacies,
    getPharmacyDetails,
    getPharmacyDetailsPage,
    getPendingPharmacies,
    verifyPharmacyLicense,
    approvePharmacy,
    rejectPharmacy,
    updatePharmacyStatus,
    deletePharmacy
};