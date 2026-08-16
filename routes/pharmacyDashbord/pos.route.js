const express = require('express');
const router = express.Router();

const posController = require('../../controllers/pharmacyDashbord/pos.controller');
const { isAuth } = require('../../middleware/auth');
const notificationCounter = require('../../middleware/medStataus');

// POS main page
router.get('/pos/:id', isAuth, notificationCounter, posController.posPage);

// Live medicine search (JSON)
router.get('/pos/:id/search', isAuth, posController.searchMedicines);

// Complete checkout & deduct stock
router.post('/pos/:id/checkout', isAuth, posController.checkoutSale);

// Sales history (JSON)
router.get('/pos/:id/sales', isAuth, posController.getRecentSales);

// Single invoice details (JSON)
router.get('/pos/:id/invoice/:saleId', isAuth, posController.getInvoiceDetails);

module.exports = router;
