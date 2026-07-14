const Pharmacy = require('../models/pharmacy.model');
const User = require('../models/user.model');
const PhMedicen = require('../models/PhMedicine.model');
const bcrypt = require('bcrypt');




const pharmRegister = async (req, res) => {
    const { pharmName, email, owner, phone, address, city, license, password, password2 } = req.body;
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

        // 1. احفظ الصيدلية أول
        const newPharm = new Pharmacy({
            pharmName, email, owner, phone,
            address, city, license,
            password: hashedPassword,
            status: 'pending'
        });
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
const login = async (req, res) => {
    const { email, password } = req.body;
    const oldData = { email };

    if (!email || !password) {
        console.log('Please enter all required fields.');
        return res.render('sitePages/login', {
            msg: 'يرجي إدخال جميع البيانات المطلوبة.',
            oldData,
            page: 'login', pharm: null
        })
    }

    try {
        const existPharm = await Pharmacy.findOne({ email: email });
        if (!existPharm) {
            console.log('Please enter all required fields.');
            return res.render('sitePages/login', {
                msg: 'البريد الإلكتروني غير صحيح.',
                oldData,
                page: 'login', pharm: null
            })
        }

        const isMatch = await bcrypt.compare(password, existPharm.password);
        if (!isMatch) {
            console.log('password wrong');
            return res.render('sitePages/login', {
                msg: 'كلمة المرور غير صحيحة.',
                oldData,
                page: 'login', pharm: null
            })
        }

        req.session.pharmId = existPharm._id;
        req.session.pharmName = existPharm.pharmName;

        existPharm.isLOggedIn = true;
        await existPharm.save();
        return res.redirect('/');
    } catch (error) {
        console.log(error);
        res.render('sitePages/login', {
            msg: 'حدث خطأ أثناء تسجيل الدخول. حاول مرة أخرى.',
            oldData,
            page: 'login',
            pharm: null
        });
    }
}

// pharm page handel
const pharmPage = async (req, res) => {
    try {
        
        const pharm = await Pharmacy.findById(req.params.id);
        const meds = await PhMedicen.find({ pharmacy: pharm._id }).populate('medisenc');

        res.render('sitePages/pharmPage', {
            pharm, meds, page: 'pharmPage'
        });
    } catch (error) {
        console.log(error);
    }
}

// handel logout
const logout = async (req, res) => {
    const pharm = await Pharmacy.findById(req.session.pharmId);
    req.session.destroy(async (err) => {
        if (err) {
            console.log(err);
            return res.send('حدث خطأ أثناء تسجيل الخروج.');
        }
        // pharm.isLOggedIn = false;
        await pharm.save();
        console.log(pharm.isLOggedIn);
        res.redirect('/login');
    })
}

// all pharmacies
const allPharms = async (req, res) => {
    try {
        const pharm = await Pharmacy.findById(req.session.pharmId);
        const pharms = await Pharmacy.find();
        res.render('sitePages/pharmaies', {
            page: 'allPharms', pharms, pharm
        });
    } catch (error) {
        console.log(error);
        return res.status(500).send('حدث خطأ أثناء جلب بيانات الصيدليات.');
    }
}


module.exports = { pharmRegister, login, pharmPage, logout, allPharms }