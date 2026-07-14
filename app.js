const express = require('express');
const path= require('path');
const mongoose= require('mongoose');
const session= require('express-session');
// const MongoStore= require('connect-mongo');

// db file
const connDB= require('./config/db');

// routes
const pharmRoutes= require('./routes/pharmacy.route');
const userRoutes= require('./routes/user.route');
const pharmacy_dashbord= require('./routes/pharmacyDashbord/home_dashbord.route');
const medicine= require('./routes/pharmacyDashbord/medicine.route');
const notifications= require('./routes/pharmacyDashbord/notifications.route');
const offersRoutes = require('./routes/pharmacyDashbord/offers.route');


const notificationCounter = require('./middleware/medStataus');


const cookieParser = require('cookie-parser');

// pharmacy model
const Pharmacy = require('./models/pharmacy.model');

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






app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/med_details/:pharmacyId/:medicineId', notificationCounter);
app.use('/pharmacy_dashbord/:id', notificationCounter);
app.use('/medicine_home/:id', notificationCounter);
app.use('/add_medicine/:id', notificationCounter);
app.use('/edit_medicine/:id', notificationCounter);
app.use('/offers_home/:id', notificationCounter);
app.use('/add_offer/:pharmacyId/:medicineId', notificationCounter);
app.use(notifications);

app.use(pharmRoutes);
app.use(userRoutes);
app.use(pharmacy_dashbord);
app.use(medicine);
app.use(offersRoutes);






app.get('/', async (req, res) => {
    const pharm= await Pharmacy.findById(req.session.pharmId); 
    res.render('index', { 
        pharm,
        page: 'siteHome',
    });
});



app.get('/categoriesSite', async (req, res) => {
    const pharm= await Pharmacy.findById(req.session.pharmId); 
    res.render('sitePages/categories', { page: 'categoriesSite', pharm });
});

app.get('/offersSite', async (req, res) => {
    const pharm= await Pharmacy.findById(req.session.pharmId);
    res.render('sitePages/offersSite', { page: 'offersSite', pharm });
});

app.get('/we', async (req, res) => {
    const pharm= await Pharmacy.findById(req.session.pharmId);
    res.render('sitePages/whoWeAre', { page: 'we', pharm });
});
    

    
app.get('/forgetPass', (req, res) => {
    res.render('sitePages/forgetPass', { page: 'forgetPass', pharm: null });
});








connDB();

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});
