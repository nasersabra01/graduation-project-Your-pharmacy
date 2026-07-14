

const Notification = require('../models/Notifications.model');
const getStatusNotifications = require('../utils/getStatusNotifications');

const notificationCounter = async (req, res, next) => {
    try {
        const pharmacyId = req.params.id || req.params.pharmacyId;

        const systemCount = await Notification.countDocuments({ pharmacy: pharmacyId, isRead: false });

        const statusNotifications = await getStatusNotifications(pharmacyId);



        res.locals.systemCount = systemCount;
        res.locals.statusCount = statusNotifications.length || 0;
        res.locals.notificationCount = systemCount + statusNotifications.length || 0;



        next();

    } catch (err) {
        next(err);
    }
};

module.exports = notificationCounter;