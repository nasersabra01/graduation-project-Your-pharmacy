const User = require('../../models/user.model');
const Pharmacy = require('../../models/pharmacy.model');
const bcrypt = require('bcrypt');


const getUsers = async (req, res) => {
    try {
        const searchTerm = (req.query.q || '').trim();
        let query = { role: 'مستخدم' };

        if (searchTerm) {
            const regex = new RegExp(searchTerm, 'i');
            query.$or = [
                { userName: regex },
                { email: regex },
                { address: regex }
            ];
        }

        const users = await User.find(query).select('-password').sort({ createdAt: -1 }).lean();

        const totalUsers = await User.countDocuments({ role: 'مستخدم' });
        const totalPharmacists = await User.countDocuments({ role: 'صيدلي' });
        const totalAdmins = await User.countDocuments({ role: 'admin' });
        const totalPharmacies = await Pharmacy.countDocuments();
        const pendingPharmacies = await Pharmacy.countDocuments({ status: 'pending' });

        res.render('admin/users', {
            page: 'adminUsers',
            users,
            searchTerm,
            stats: {
                totalUsers,
                totalPharmacists,
                totalAdmins,
                totalPharmacies,
                pendingPharmacies
            }
        });
    } catch (error) {
        console.error('Error fetching admin users list:', error);
        res.status(500).send('حدث خطأ أثناء جلب قائمة المستخدمين.');
    }
};




const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({
                success: false,
                msg: 'المستخدم غير موجود.'
            });
        }

        await User.findByIdAndDelete(id);

        return res.json({
            success: true,
            msg: 'تم حذف المستخدم بنجاح.'
        });
    } catch (error) {
        console.error('Error deleting user by admin:', error);
        return res.status(500).json({
            success: false,
            msg: 'حدث خطأ أثناء حذف المستخدم.'
        });
    }
};

module.exports = {
    getUsers,
    deleteUser
};
