const Tips = require('../../models/Tips.model');
const Pharmacy = require('../../models/pharmacy.model');

// Get all tips for a pharmacy
const getTipsHome = async (req, res) => {
    try {
        const pharm = await Pharmacy.findById(req.params.id);
        const tips = await Tips.find({ pharmacy: pharm._id }).sort({ createdAt: -1 });
        
        res.render('pharmacyDashbord/tips/tips_home', {
            page: 'tips_home',
            pharmacy: pharm,
            pharm,
            tips
        });
    } catch (error) {
        console.error("Error fetching tips:", error);
        res.status(500).send("حدث خطأ داخلي في الخادم");
    }
};

// Render add tip page
const getAddTip = async (req, res) => {
    try {
        const pharm = await Pharmacy.findById(req.params.pharmacyId);
        res.render('pharmacyDashbord/tips/add_tip', {
            page: 'add_tip',
            pharmacy: pharm,
            pharm
        });
    } catch (error) {
        console.error("Error rendering add tip page:", error);
        res.status(500).send("حدث خطأ داخلي في الخادم");
    }
};

// Handle add tip
const postAddTip = async (req, res) => {
    try {
        const { title, content } = req.body;
        const pharmId = req.params.pharmacyId;

        if (!title || !content) {
            return res.status(400).send("العنوان والمحتوى مطلوبان");
        }

        const newTip = new Tips({
            pharmacy: pharmId,
            title,
            content
        });

        await newTip.save();
        res.redirect(`/tips_home/${pharmId}`);
    } catch (error) {
        console.error("Error adding tip:", error);
        res.status(500).send("حدث خطأ داخلي في الخادم");
    }
};

// Render edit tip page
const getEditTip = async (req, res) => {
    try {
        const pharm = await Pharmacy.findById(req.params.pharmacyId);
        const tip = await Tips.findById(req.params.tipId);
        
        if (!tip) {
            return res.status(404).send("النصيحة غير موجودة");
        }

        res.render('pharmacyDashbord/tips/edit_tip', {
            page: 'edit_tip',
            pharmacy: pharm,
            pharm,
            tip
        });
    } catch (error) {
        console.error("Error rendering edit tip page:", error);
        res.status(500).send("حدث خطأ داخلي في الخادم");
    }
};

// Handle edit tip
const postEditTip = async (req, res) => {
    try {
        const { title, content, isActive } = req.body;
        const { pharmacyId, tipId } = req.params;

        await Tips.findByIdAndUpdate(tipId, {
            title,
            content,
            isActive: isActive === 'on' ? true : false
        });

        res.redirect(`/tips_home/${pharmacyId}`);
    } catch (error) {
        console.error("Error updating tip:", error);
        res.status(500).send("حدث خطأ داخلي في الخادم");
    }
};

// Handle delete tip (or toggle active)
const postDeleteTip = async (req, res) => {
    try {
        const { pharmacyId, tipId } = req.params;
        await Tips.findByIdAndDelete(tipId);
        res.redirect(`/tips_home/${pharmacyId}`);
    } catch (error) {
        console.error("Error deleting tip:", error);
        res.status(500).send("حدث خطأ داخلي في الخادم");
    }
};

module.exports = {
    getTipsHome,
    getAddTip,
    postAddTip,
    getEditTip,
    postEditTip,
    postDeleteTip
};
