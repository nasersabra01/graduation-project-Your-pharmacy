const mongoose= require('mongoose');

const connDB= async () => {
    try {
        await mongoose.connect("mongodb://127.0.0.1:27017/yourPharm");
        console.log('db connected sucsseesfully');
    } catch (error) {
        console.log(error.message, 'db connection failde');
        process.exit(1);
    }
}

module.exports= connDB;