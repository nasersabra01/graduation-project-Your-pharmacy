const express = require('express');
const router = express.Router();

const pharmControler = require('../controllers/pharmacy.controler');
const { isAuth } = require('../middleware/auth');

// get - register page
router.get('/register', (req, res) => {
    res.render('sitePages/register', {
        page: 'pharmRegister',
        oldData: {}, pharm: null,
    });
});

// post - handeling register
router.post('/pharmRegister', pharmControler.pharmRegister);

// get - login page
router.get('/login', (req, res) => {
    res.render('sitePages/login', { page: 'login', oldData: {}, pharm: null });
});

// post - handeling login
router.post('/login', pharmControler.login);

// get - pharm page
router.get('/pharmPage/:id', pharmControler.pharmPage);
router.get('/pharmacy/:id', pharmControler.pharmPage);

// get - medicine detail
router.get('/medicine/:id', pharmControler.medicineDetail);

// get - logout
router.get('/logout', pharmControler.logout);

// get - all pharmacies
router.get('/allPharms', pharmControler.allPharms);

// post - submit pharmacy rating
router.post('/pharmacies/:id/rate', pharmControler.submitPharmacyRating);

module.exports = router;