const express = require('express');
const router = express.Router();

const notificationsControler = require('../../controllers/pharmacyDashbord/notifications.controler');
const { isAuth } = require('../../middleware/auth');

router.get('/pharmacy_dashbord/:id/notifications', isAuth, notificationsControler.getNotifications);
router.get('/pharmacy_dashbord/:id/notifications/selectAllReaded', isAuth, notificationsControler.allReaded);
router.delete('/pharmacy_dashbord/:id/notifications/:noteId', isAuth, notificationsControler.deleteNotification);
router.get('/pharmacy_dashbord/:id/notifications/deleteReaded', isAuth, notificationsControler.deleteReaded);

module.exports = router;
