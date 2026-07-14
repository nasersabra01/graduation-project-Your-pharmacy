const express = require('express');
const router = express.Router();

const offersControler = require('../../controllers/pharmacyDashbord/offers.controler');
const { isAuth } = require('../../middleware/auth');

router.get('/offers_home/:id', isAuth, offersControler.offersHome);
router.get('/add_offer/:pharmacyId/:medicineId', isAuth, offersControler.addOfferPage);
router.post('/add_offer/:pharmacyId/:medicineId', isAuth, offersControler.addOffer);

module.exports = router;