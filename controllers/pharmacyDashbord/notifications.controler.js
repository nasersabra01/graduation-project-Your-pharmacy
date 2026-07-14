const Pharmacy = require('../../models/pharmacy.model');
const Medisen = require('../../models/Medisenc.model');
const PhMedicen = require('../../models/PhMedicine.model');
const Notification = require('../../models/Notifications.model');
const getStatusNotifications = require('../../utils/getStatusNotifications');

const getNotifications = async (req, res) => {
    const pharmacy = await Pharmacy.findById(req.params.id);
    const notifications = await Notification.find({ pharmacy: req.params.id }).populate('medicine').sort({ createdAt: -1 });
    const statusNotifications = await getStatusNotifications(pharmacy._id);
    const systemNotifications = notifications.map(n => ({
        ...n.toObject(),
        source: 'SYSTEM'
    }));

    let allNotifications = [
        ...systemNotifications,
        ...statusNotifications
    ];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // console.log(today);

    const system_note = allNotifications.filter(n => n.source === 'SYSTEM');
    const status_note = allNotifications.filter(n => n.source === 'STATUS');
    const exp_note = allNotifications.filter(n => n.type === 'EXPIRED');
    const low_note = allNotifications.filter(n => n.type === 'LOW_STOCK');
    const unava_note = allNotifications.filter(n => n.type === 'UNAVAILABLE');
    const today_note = allNotifications.filter(n => {
        const d = new Date(n.createdAt);
        d.setHours(0, 0, 0, 0);

        return d.getTime() === today.getTime();
    });


    const key = req.query.key?.trim();
    switch (key) {
        case 'system_note':
            allNotifications = system_note;
            break;
        case 'status_note':
            allNotifications = status_note;
            break;
        case 'exp_note':
            allNotifications = exp_note;
            break;
        case 'unava_note':
            allNotifications = unava_note;
            break;
        case 'low_note':
            allNotifications = low_note;
            break;
        case 'today_note':
            allNotifications = today_note;
            break;
        case 'all_note':
            break;
        default:
            break;
    }

    allNotifications.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );



    res.render('pharmacyDashbord/notifications', {
        page: 'مركز الإشعارات', pharmacy, notifications: allNotifications
        , today_note, exp_note, unava_note, low_note, system_note, status_note, key,
    });
};

const deleteNotification = async (req, res) => {
    try {
        const { id, noteId } = req.params;
        const deleted = await Notification.findOneAndDelete({ _id: noteId, pharmacy: id });
        if (!deleted) {
            return res.status(404).json({ success: false, message: 'الإشعار غير موجود' });
        }
        res.json({ success: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'حدث خطأ أثناء حذف الإشعار' });
    }
};

const allReaded= async (req, res) => {
    try {
        const { id } = req.params;
        await Notification.updateMany({ pharmacy: id, isRead: { $ne: true } }, { $set: { isRead: true } });
        return res.redirect(`/pharmacy_dashbord/${id}/notifications`);
    } catch (error) {
        console.error('Error marking all notifications read', error);
        return res.redirect(`/pharmacy_dashbord/${id}/notifications`);
    }
}

const deleteReaded= async (req, res) => {
    try {
        const { id } = req.params;
            const notifications = await Notification.find({ pharmacy: req.params.id });
            notifications.forEach(async (n) => {
                if (n.isRead) {
                    await Notification.findByIdAndDelete(n._id);
                }
            })
            return res.redirect(`/pharmacy_dashbord/${id}/notifications`);

    } catch (error) {
        console.error('Error deleting read notifications', error);
        return res.redirect(`/pharmacy_dashbord/${id}/notifications`);
        // return res.status(500).send('حدث خطأ أثناء حذف الإشعارات المقروءة');
    }
}

module.exports = {
    getNotifications,
    deleteNotification,
    allReaded, deleteReaded
}
