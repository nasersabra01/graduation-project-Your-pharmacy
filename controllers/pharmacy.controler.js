const Pharmacy = require('../models/pharmacy.model');
const User = require('../models/user.model');
const PhMedicen = require('../models/PhMedicine.model');
const Offers = require('../models/Offers.model');
const Tips = require('../models/Tips.model');
const PharmacyRating = require('../models/pharmacyRating.model');
const { calculateAverageRating } = require('../utils/pharmacyRating');
const bcrypt = require('bcrypt');


const parseLocation = (latInput, lngInput) => {
    if (latInput === undefined || latInput === null || String(latInput).trim() === '' ||
        lngInput === undefined || lngInput === null || String(lngInput).trim() === '') {
        return undefined;
    }
    const lat = Number(latInput);
    const lng = Number(lngInput);
    if (isNaN(lat) || isNaN(lng)) return undefined;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return undefined;
    return {
        type: 'Point',
        coordinates: [lng, lat] // [longitude, latitude]
    };
};

const pharmRegister = async (req, res) => {
    const { pharmName, email, owner, phone, address, city, license, password, password2, latitude, longitude } = req.body;
    // const oldData = { pharmName, email, owner, phone, address, city, license };

    try {

        // تحقق من الحقول
        if (!pharmName || !email || !owner || !phone || !address || !city || !license || !password || !password2) {
            return res.json({
                activeTab: 'pharmacy',
                success: false,
                msg: 'يرجى إدخال جميع البيانات المطلوبة.'
            });
        }

        // تحقق من صحة الإيميل
        const emailRegex = /^\S+@\S+\.\S+$/;
        if (!emailRegex.test(email)) {
            return res.json({
                activeTab: 'pharmacy',
                success: false,
                msg: 'البريد الإلكتروني غير صالح.'
            });
        }

        // تحقق إن الإيميل مش مستخدم
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.json({
                activeTab: 'pharmacy',
                success: false,
                msg: 'هذا الإيميل مستخدم مسبقاً.'
            });
        }

        if (password !== password2) {
            return res.json({
                activeTab: 'pharmacy',
                success: false,
                msg: 'كلمة المرور غير متطابقة.'
            });
        }

        // تشفير الباسورد
        const hashedPassword = await bcrypt.hash(password, 10);
        const locationObj = parseLocation(latitude, longitude);

        // 1. احفظ الصيدلية أول
        const newPharmData = {
            pharmName, email, owner, phone,
            address, city, license,
            password: hashedPassword,
            status: 'pending'
        };
        if (locationObj) {
            newPharmData.location = locationObj;
        }

        const newPharm = new Pharmacy(newPharmData);
        await newPharm.save();

        // 2. احفظ في Users مع pharmacyId
        const newUserPh = new User({
            userName: owner,
            email: email,
            role: 'صيدلي',
            address: address,
            password: hashedPassword,
            pharmacyId: newPharm._id // ← الرابط بينهم
        });
        await newUserPh.save();

        return res.json({
            activeTab: 'pharmacy',
            success: true,
            msg: 'تم تسجيل الصيدلية بنجاح، في انتظار الموافقة.',
            redirect: '/login',
        });

    } catch (error) {
        console.log(error);
        return res.json({
            activeTab: 'pharmacy',
            success: false,
            msg: 'حدث خطأ أثناء التسجيل. حاول مرة أخرى.'
        });
    }
};

// handel login
// const login = async (req, res) => {
//     const { email, password } = req.body;

//     if (!email || !password) {
//         return res.json({
//             success: false,
//             msg: 'يرجى إدخال جميع البيانات المطلوبة.'
//         });
//     }

//     try {
//         const existUser = await User.findOne({ email: email });
//         if (!existUser) {
//             return res.json({
//                 success: false,
//                 msg: 'البريد الإلكتروني غير صحيح.'
//             });
//         }

//         const isMatch = await bcrypt.compare(password, existUser.password);
//         if (!isMatch) {
//             return res.json({
//                 success: false,
//                 msg: 'كلمة المرور غير صحيحة.'
//             });
//         }

//         if (existUser.role === 'صيدلي') {
//             let existPharm = null;
//             if (existUser.pharmacyId) {
//                 existPharm = await Pharmacy.findById(existUser.pharmacyId);
//             }
//             // Fallback: search by email if pharmacyId was not saved in older records
//             if (!existPharm) {
//                 existPharm = await Pharmacy.findOne({ email: existUser.email });
//             }

//             if (!existPharm) {
//                 return res.json({
//                     success: false,
//                     msg: 'بيانات الصيدلية غير موجودة.'
//                 });
//             }
//             req.session.pharmId = existPharm._id;
//             req.session.pharmName = existPharm.pharmName;

//             existPharm.isLOggedIn = true;
//             await existPharm.save();
//         } else {
//             // normal user
//             req.session.userId = existUser._id;
//             req.session.userName = existUser.userName;

//             existUser.isLOggedIn = true;
//             await existUser.save();
//         }

//         return res.json({
//             success: true,
//             redirect: '/'
//         });
//     } catch (error) {
//         console.error(error);
//         return res.json({
//             success: false,
//             msg: 'حدث خطأ أثناء تسجيل الدخول. حاول مرة أخرى.'
//         });
//     }
// }

const login = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.json({
            success: false,
            msg: 'يرجى إدخال جميع البيانات المطلوبة.'
        });
    }

    try {
        const existUser = await User.findOne({ email: email });

        if (!existUser) {
            return res.json({
                success: false,
                msg: 'البريد الإلكتروني غير صحيح.'
            });
        }

        const isMatch = await bcrypt.compare(password, existUser.password);

        if (!isMatch) {
            return res.json({
                success: false,
                msg: 'كلمة المرور غير صحيحة.'
            });
        }

        // =========================
        // ADMIN
        // =========================
        if (existUser.role === 'admin') {

            req.session.userId = existUser._id;
            req.session.userName = existUser.userName;
            req.session.role = existUser.role;

            existUser.isLOggedIn = true;
            await existUser.save();

            return res.json({
                success: true,
                redirect: '/admin/dashboard'
            });
        }

        // =========================
        // PHARMACY
        // =========================
        if (existUser.role === 'صيدلي') {

            let existPharm = null;

            if (existUser.pharmacyId) {
                existPharm = await Pharmacy.findById(existUser.pharmacyId);
            }

            // Fallback: search by email
            if (!existPharm) {
                existPharm = await Pharmacy.findOne({
                    email: existUser.email
                });
            }

            if (!existPharm) {
                return res.json({
                    success: false,
                    msg: 'بيانات الصيدلية غير موجودة.'
                });
            }
            if (existPharm.status === 'pending') {
                return res.json({
                    success: false,
                    msg: 'طلب الصيدلية قيد المراجعة من الإدارة.'
                });
            }

            if (existPharm.status === 'rejected') {
                return res.json({
                    success: false,
                    msg: 'تم رفض طلب انضمام الصيدلية.'
                });
            }

            req.session.pharmId = existPharm._id;
            req.session.pharmName = existPharm.pharmName;
            req.session.userId = existUser._id;
            req.session.role = existUser.role;

            existPharm.isLOggedIn = true;
            await existPharm.save();

        } else {

            // =========================
            // NORMAL USER
            // =========================

            req.session.userId = existUser._id;
            req.session.userName = existUser.userName;
            req.session.role = existUser.role;

            existUser.isLOggedIn = true;
            await existUser.save();
        }

        return res.json({
            success: true,
            redirect: '/'
        });

    } catch (error) {

        console.error(error);

        return res.json({
            success: false,
            msg: 'حدث خطأ أثناء تسجيل الدخول. حاول مرة أخرى.'
        });
    }
};

// pharm page handel
const pharmPage = async (req, res) => {
    try {
        const pharm = await Pharmacy.findById(req.params.id);
        if (!pharm) {
            return res.status(404).send('الصيدلية غير موجودة');
        }

        const meds = await PhMedicen.find({ pharmacy: pharm._id }).populate('medisenc');
        const offers = await Offers.find({ pharmacy: pharm._id }).populate({ path: 'medicine', populate: { path: 'medisenc' } });
        const tips = await Tips.find({ pharmacy: pharm._id, isActive: true }).sort({ createdAt: -1 });

        const ratings = await PharmacyRating.find({ pharmacy: pharm._id })
            .populate('user', 'userName email')
            .sort({ createdAt: -1 })
            .lean();
        const reviewSummary = calculateAverageRating(ratings);
        const userRating = req.session && req.session.userId
            ? await PharmacyRating.findOne({ pharmacy: pharm._id, user: req.session.userId }).lean()
            : null;

        const normalizedPharm = pharm.toObject ? pharm.toObject() : pharm;
        normalizedPharm.workHours = !normalizedPharm.workHours || !String(normalizedPharm.workHours).trim()
            ? '8:00 AM - 6:00 PM'
            : String(normalizedPharm.workHours).trim().replace(/\s+/g, ' ');

        if (!/AM|PM/i.test(normalizedPharm.workHours)) {
            const match = normalizedPharm.workHours.match(/(\d{1,2})(?::(\d{2}))?\s*-\s*(\d{1,2})(?::(\d{2}))?/i);
            if (match) {
                const formatHour = (hour, minute = '00') => {
                    const h = Number(hour);
                    const normalizedHour = h % 12 === 0 ? 12 : h % 12;
                    const suffix = h >= 12 ? 'PM' : 'AM';
                    return `${normalizedHour}:${String(minute).padStart(2, '0')} ${suffix}`;
                };
                normalizedPharm.workHours = `${formatHour(match[1], match[2] || '00')} - ${formatHour(match[3], match[4] || '00')}`;
            }
        }

        res.render('sitePages/pharmPage', {
            pharm: normalizedPharm,
            meds,
            offers,
            tips,
            ratings,
            reviewSummary,
            userRating,
            page: 'pharmPage',
            user: req.session.userId ? { userName: req.session.userName, _id: req.session.userId } : null
        });
    } catch (error) {
        console.log(error);
        res.status(500).send('حدث خطأ أثناء جلب صفحة الصيدلية.');
    }
}

const medicineDetail = async (req, res) => {
    try {
        const med = await PhMedicen.findById(req.params.id).populate('medisenc');
        if (!med) {
            return res.status(404).send('الدواء غير موجود');
        }

        const pharmacy = await Pharmacy.findById(med.pharmacy);

        const now = new Date();
        const activeOffer = await Offers.findOne({
            medicine: med._id,
            pharmacy: pharmacy._id,
            isActive: true,
            startDate: { $lte: now },
            $or: [
                { endDate: { $gte: now } },
                { endDate: null }
            ]
        }).sort({ endDate: 1 });

        // Render public medicine detail page for normal users (no dashboard)
        // pass `pharm` so the public navbar shows pharmacy dropdown when appropriate
        res.render('sitePages/medicine_detail', {
            page: 'medicineDetail',
            med,
            pharmacy,
            pharm: pharmacy,
            activeOffer,
            user: req.session.userId ? { userName: req.session.userName, _id: req.session.userId } : null
        });
    } catch (error) {
        console.error(error);
        res.status(500).send('حدث خطأ أثناء جلب تفاصيل الدواء.');
    }
}

// handel logout
const logout = async (req, res) => {
    try {
        if (req.session.pharmId) {
            const pharm = await Pharmacy.findById(req.session.pharmId);
            if (pharm) {
                pharm.isLOggedIn = false;
                await pharm.save();
            }
        }
        if (req.session.userId) {
            const user = await User.findById(req.session.userId);
            if (user) {
                user.isLOggedIn = false;
                await user.save();
            }
        }
    } catch (error) {
        console.error('Error updating logout status:', error);
    }

    req.session.destroy((err) => {
        if (err) {
            console.error('Session destroy error:', err);
            return res.send('حدث خطأ أثناء تسجيل الخروج.');
        }
        res.redirect('/login');
    });
}

// all pharmacies
const allPharms = async (req, res) => {
    try {
        const pharm = await Pharmacy.findById(req.session.pharmId);
        const pharms = await Pharmacy.find({ status: 'approved' }).lean();

        for (const pharmacy of pharms) {
            const ratings = await PharmacyRating.find({ pharmacy: pharmacy._id }).lean();
            const total = ratings.reduce((sum, item) => sum + Number(item.rating || 0), 0);
            pharmacy.ratingAverage = ratings.length ? Number((total / ratings.length).toFixed(1)) : 0;
            pharmacy.ratingCount = ratings.length;
        }

        res.render('sitePages/pharmaies', {
            page: 'allPharms', pharms, pharm
        });
    } catch (error) {
        console.log(error);
        return res.status(500).send('حدث خطأ أثناء جلب بيانات الصيدليات.');
    }
}


const submitPharmacyRating = async (req, res) => {
    try {
        if (!req.session || !req.session.userId) {
            return res.status(401).json({ success: false, msg: 'يجب تسجيل الدخول أولاً لتقييم الصيدلية.' });
        }

        const { pharmacyId, rating, comment } = req.body;

        if (!pharmacyId || !rating) {
            return res.status(400).json({ success: false, msg: 'بيانات التقييم غير مكتملة.' });
        }

        const pharmacy = await Pharmacy.findById(pharmacyId);
        if (!pharmacy) {
            return res.status(404).json({ success: false, msg: 'الصيدلية غير موجودة.' });
        }

        const normalizedRating = Number(rating);
        if (Number.isNaN(normalizedRating) || normalizedRating < 1 || normalizedRating > 5) {
            return res.status(400).json({ success: false, msg: 'التقييم يجب أن يكون بين 1 و 5.' });
        }

        const existingRating = await PharmacyRating.findOne({
            pharmacy: pharmacyId,
            user: req.session.userId
        });

        if (existingRating) {
            existingRating.rating = normalizedRating;
            existingRating.comment = comment || '';
            await existingRating.save();
        } else {
            await PharmacyRating.create({
                pharmacy: pharmacyId,
                user: req.session.userId,
                rating: normalizedRating,
                comment: comment || ''
            });
        }

        const allRatings = await PharmacyRating.find({ pharmacy: pharmacyId }).lean();
        const summary = calculateAverageRating(allRatings);

        return res.json({
            success: true,
            msg: 'تم حفظ التقييم بنجاح.',
            average: summary.average,
            count: summary.count
        });
    } catch (error) {
        console.error('Submit pharmacy rating error:', error);
        return res.status(500).json({ success: false, msg: 'حدث خطأ أثناء حفظ التقييم.' });
    }
};

module.exports = { pharmRegister, login, pharmPage, medicineDetail, logout, allPharms, submitPharmacyRating }