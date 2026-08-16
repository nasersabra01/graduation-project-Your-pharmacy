const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/user.model');

const createAdmin = async () => {
    try {
        await mongoose.connect('mongodb://127.0.0.1:27017/yourPharm');

        console.log('DB connected successfully');

        const existingAdmin = await User.findOne({ role: 'admin' });

        if (existingAdmin) {
            console.log('Admin already exists');
            return;
        }

        const hashedPassword = await bcrypt.hash('123', 10);

        // إنشاء Admin
        const admin = new User({
            userName: 'admin',
            email: 'admin@admin.com',
            role: 'admin',
            address: 'Admin',
            password: hashedPassword
        });

        await admin.save();

        console.log('Admin created successfully');
        console.log('Email: admin@admin.com');
        console.log('Password: 123');

    } catch (error) {
        console.error('Error creating admin:', error);

    } finally {
        await mongoose.disconnect();
    }
};

createAdmin();