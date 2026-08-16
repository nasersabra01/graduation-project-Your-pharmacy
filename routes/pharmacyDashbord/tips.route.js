const express = require('express');
const router = express.Router();
const tipsController = require('../../controllers/pharmacyDashbord/tips.controller');

// View all tips
router.get('/tips_home/:id', tipsController.getTipsHome);

// Add tip pages
router.get('/add_tip/:pharmacyId', tipsController.getAddTip);
router.post('/add_tip/:pharmacyId', tipsController.postAddTip);

// Edit tip pages
router.get('/edit_tip/:pharmacyId/:tipId', tipsController.getEditTip);
router.post('/edit_tip/:pharmacyId/:tipId', tipsController.postEditTip);

// Delete tip
router.post('/delete_tip/:pharmacyId/:tipId', tipsController.postDeleteTip);

module.exports = router;
