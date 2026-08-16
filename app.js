try { require('dotenv').config(); } catch (e) { }
const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const session = require('express-session');
// const MongoStore= require('connect-mongo');

// db file
const connDB = require('./config/db');

// routes
const adminDashboard = require('./routes/admin/adminDashboard.route');
const pharmRoutes = require('./routes/pharmacy.route');
const userRoutes = require('./routes/user.route');
const pharmacy_dashbord = require('./routes/pharmacyDashbord/home_dashbord.route');
const medicine = require('./routes/pharmacyDashbord/medicine.route');
const notifications = require('./routes/pharmacyDashbord/notifications.route');
const offersRoutes = require('./routes/pharmacyDashbord/offers.route');
const tipsRoutes = require('./routes/pharmacyDashbord/tips.route');
const posRoutes = require('./routes/pharmacyDashbord/pos.route');
const adminPharmacies =
    require('./routes/admin/pharmacies.route');
const adminUsersRoutes =
    require('./routes/admin/users.route');
const adminLicensesRoutes =
    require('./routes/admin/licenses.route');


const notificationCounter = require('./middleware/medStataus');


const cookieParser = require('cookie-parser');

// pharmacy model
const Pharmacy = require('./models/pharmacy.model');
const User = require('./models/user.model');
const Medisenc = require('./models/Medisenc.model');
const PhMedicine = require('./models/PhMedicine.model');
const PharmacyRating = require('./models/pharmacyRating.model');
const { normalizeSearchTerm, parseMedicineSearchQuery, filterMedicineMatches } = require('./utils/medicineSearch');

const app = express();
const port = 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

app.use(session({
    secret: 'mySecretKey123',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 4 } // 2 h
}))

// middleware to populate user and pharmacy to locals
app.use(async (req, res, next) => {
    res.locals.pharm = null;
    res.locals.user = null;
    res.locals.googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY || '';
    if (req.session.pharmId) {
        try {
            res.locals.pharm = await Pharmacy.findById(req.session.pharmId);
        } catch (err) {
            console.error('Error fetching session pharmacy:', err);
        }
    }
    if (req.session.userId) {
        try {
            res.locals.user = await User.findById(req.session.userId);
        } catch (err) {
            console.error('Error fetching session user:', err);
        }
    }
    next();
});

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/med_details/:pharmacyId/:medicineId', notificationCounter);
app.use('/pharmacy_dashbord/:id', notificationCounter);
app.use('/medicine_home/:id', notificationCounter);
app.use('/add_medicine/:id', notificationCounter);
app.use('/edit_medicine/:id', notificationCounter);
app.use('/offers_home/:id', notificationCounter);
app.use('/add_offer/:pharmacyId', notificationCounter);
app.use('/add_offer/:pharmacyId/:medicineId', notificationCounter);
app.use('/edit_offer/:pharmacyId/:offerId', notificationCounter);
app.use('/tips_home/:id', notificationCounter);
app.use('/add_tip/:pharmacyId', notificationCounter);
app.use('/edit_tip/:pharmacyId/:tipId', notificationCounter);
app.use('/pos/:id', notificationCounter);

app.use('/admin', adminDashboard);
app.use('/admin', adminPharmacies);
app.use('/admin', adminUsersRoutes);
app.use('/admin', adminLicensesRoutes);

app.use(notifications);

app.use(pharmRoutes);
app.use(userRoutes);
app.use(pharmacy_dashbord);
app.use(medicine);
app.use(offersRoutes);
app.use(tipsRoutes);
app.use(posRoutes);





app.get('/', async (req, res) => {
    const pharm = await Pharmacy.findById(req.session.pharmId);
    const featuredPharmacies = await Pharmacy.find({ status: 'approved' }).sort({ createdAt: -1 }).limit(10).lean();

    for (const pharmacy of featuredPharmacies) {
        const ratings = await PharmacyRating.find({ pharmacy: pharmacy._id }).lean();
        const total = ratings.reduce((sum, item) => sum + Number(item.rating || 0), 0);
        pharmacy.ratingAverage = ratings.length ? Number((total / ratings.length).toFixed(1)) : 0;
        pharmacy.ratingCount = ratings.length;
    }

    res.render('index', {
        pharm,
        page: 'siteHome',
        searchTerm: '',
        searchResults: [],
        featuredPharmacies,
    });
});

app.get('/search', async (req, res) => {
    const pharm = await Pharmacy.findById(req.session.pharmId);
    const rawSearchTerm = req.query.q || '';
    const searchTerm = normalizeSearchTerm(rawSearchTerm);
    const cityFilter = req.query.city || '';
    const dosageFilter = req.query.dose || '';
    const sortBy = req.query.sort || 'priceAsc';
    const { name, dosage } = parseMedicineSearchQuery(searchTerm);
    const finalDosage = dosageFilter || dosage;

    let searchResults = [];

    if (searchTerm) {
        const searchName = name || searchTerm;
        const searchQuery = {
            $or: [
                { medName_ar: { $regex: searchName, $options: 'i' } },
                { medName_en: { $regex: searchName, $options: 'i' } },
                { active_ingredient: { $regex: searchName, $options: 'i' } },
                { category: { $regex: searchName, $options: 'i' } },
            ]
        };

        if (finalDosage) {
            searchQuery.$or.push(
                { concentration: Number(finalDosage) },
                { mg: { $regex: finalDosage, $options: 'i' } }
            );
        }

        const medicines = await Medisenc.find(searchQuery).select('_id medName_ar medName_en active_ingredient category concentration mg');

        if (medicines.length) {
            const filteredMedicines = filterMedicineMatches(searchName + (finalDosage ? ` ${finalDosage}` : ''), medicines);
            const filteredIds = filteredMedicines.map(medicine => medicine._id);

            const stockEntries = filteredIds.length
                ? await PhMedicine.find({ medisenc: { $in: filteredIds } })
                    .populate('medisenc')
                    .populate('pharmacy')
                : [];

            searchResults = stockEntries
                .filter(entry => entry.pharmacy && entry.pharmacy.status === 'approved')
                .map(entry => ({
                    _id: entry._id,
                    pharmacy: entry.pharmacy,
                    medicine: entry.medisenc,
                    selling_price: entry.selling_price,
                    quantity: entry.quantity,
                }));
        }
    }

    const filteredByCity = cityFilter
        ? searchResults.filter(result => result.pharmacy && result.pharmacy.city === cityFilter)
        : searchResults;

    const sortedResults = [...filteredByCity].sort((a, b) => {
        const nameA = (a.medicine?.medName_ar || a.medicine?.medName_en || '').toString();
        const nameB = (b.medicine?.medName_ar || b.medicine?.medName_en || '').toString();

        switch (sortBy) {
            case 'priceDesc':
                return Number(b.selling_price) - Number(a.selling_price);
            case 'nameAsc':
                return nameA.localeCompare(nameB, 'ar');
            case 'nameDesc':
                return nameB.localeCompare(nameA, 'ar');
            case 'priceAsc':
            default:
                return Number(a.selling_price) - Number(b.selling_price);
        }
    });

    const uniqueCities = [...new Set(searchResults
        .map(result => result.pharmacy?.city)
        .filter(Boolean))].sort();

    res.render('sitePages/searchResults', {
        pharm,
        page: 'searchResults',
        searchTerm,
        searchResults: sortedResults,
        cityFilter,
        dosageFilter: finalDosage,
        sortBy,
        uniqueCities,
    });
});



app.get('/categoriesSite', async (req, res) => {
    const pharm = await Pharmacy.findById(req.session.pharmId);
    res.render('sitePages/categories', { page: 'categoriesSite', pharm });
});

app.get('/offersSite', async (req, res) => {
    const pharm = await Pharmacy.findById(req.session.pharmId);
    const Offer = require('./models/Offers.model');

    // جلب جميع العروض النشطة مع بيانات الصيدلية والدواء
    const offers = await Offer.find({ isActive: true })
        .populate('pharmacy')
        .populate({
            path: 'medicine',
            populate: { path: 'medisenc' }
        })
        .sort({ createdAt: -1 });

    // فلترة العروض - إزالة العروض التي بياناتها ناقصة أو المنتهية فقط
    const activeOffers = offers.filter(o => {
        if (!o.pharmacy || !o.medicine || !o.medicine.medisenc) return false;
        const now = new Date();
        if (o.endDate && o.endDate < now) return false;
        return true;
    });

    // جلب قائمة الصيدليات التي لديها عروض
    const pharmacyIds = [...new Set(activeOffers.map(o => o.pharmacy._id.toString()))];
    const pharmacies = await Pharmacy.find({ _id: { $in: pharmacyIds } }).select('pharmName _id');

    res.render('sitePages/offersSite', { page: 'offersSite', pharm, offers: activeOffers, pharmacies });
});

app.get('/we', async (req, res) => {
    const pharm = await Pharmacy.findById(req.session.pharmId);
    res.render('sitePages/whoWeAre', { page: 'we', pharm });
});

app.get('/tipsSite', async (req, res) => {
    const pharm = await Pharmacy.findById(req.session.pharmId);
    const Tips = require('./models/Tips.model');
    const tips = await Tips.find({ isActive: true }).populate('pharmacy').sort({ createdAt: -1 });
    const validTips = tips.filter(t => t && t.pharmacy);
    res.render('sitePages/tipsSite', { page: 'tipsSite', pharm, tips: validTips });
});
app.get('/forgetPass', (req, res) => {
    res.render('sitePages/forgetPass', { page: 'forgetPass', pharm: null });
});








connDB();

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});
