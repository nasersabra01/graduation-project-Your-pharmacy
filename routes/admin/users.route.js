const express = require('express');
const router = express.Router();

const isAdmin = require('../../middleware/isAdmin');
const usersController = require('../../controllers/admin/users.controller');

// 1. عرض جميع المستخدمين العاديين
router.get('/users', isAdmin, usersController.getUsers);

// 2. حذف مستخدم
router.delete('/users/:id', isAdmin, usersController.deleteUser);

module.exports = router;
