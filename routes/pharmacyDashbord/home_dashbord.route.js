const express = require('express');
const router = express.Router();

const { isAuth } = require('../../middleware/auth');
const Pharmacy = require('../../models/pharmacy.model');

router.get('/pharmacy_dashbord/:id', isAuth ,async (req, res) => {
    const pharmacy= await Pharmacy.findById(req.params.id);
    console.log('welcome to pharmacr dashbord')
    res.render('pharmacyDashbord/home_dashbord', {
        pharmacy,
        page: 'الصفحة الرئيسية'
    });
})



module.exports = router;