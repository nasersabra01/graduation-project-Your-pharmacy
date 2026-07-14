const User = require('../models/user.model');
const Pharmacy = require('../models/pharmacy.model');
const bcrypt = require('bcrypt');




const userRegister = async (req, res) => {
    const { userName, email, address, password, password2 } = req.body;

    try {

        // تحقق من الحقول
        if (!userName || !email || !address || !password || !password2) {
            return res.json({
                activeTab: 'user',
                success: false,
                msg: 'يرجى إدخال جميع البيانات المطلوبة.'
            });
        }

        // تحقق من صحة الإيميل
        const emailRegex = /^\S+@\S+\.\S+$/;
        if (!emailRegex.test(email)) {
            return res.json({
                activeTab: 'user',
                success: false,
                msg: 'البريد الإلكتروني غير صالح.'
            });
        }

        //  تحقق من التكرار
        const existUser = await User.findOne({ email });
        if (existUser) {
            return res.json({
                activeTab: 'user',
                success: false,
                msg: 'هذا الإيميل مستخدم مسبقاً.'
            });
        }


        //  تحقق من تطابق الباسورد
        if (password !== password2) {
            return res.json({
                activeTab: 'user',
                success: false,
                msg: 'كلمة المرور غير متطابقة.'
            });
        }

        // تشفير الباسورد
        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            userName,
            email,
            address,
            password: hashedPassword,
            role: 'مستخدم'
        });

        await newUser.save();

        // ✅ نجاح
        return res.json({
            activeTab: 'user',
            success: true,
            redirect: '/login',
        });

    } catch (error) {
        console.error('Error:', error);

        return res.json({
            activeTab: 'user',
            success: false,
            msg: 'حدث خطأ أثناء التسجيل.'
        });
    }
};




module.exports = {
    userRegister
};