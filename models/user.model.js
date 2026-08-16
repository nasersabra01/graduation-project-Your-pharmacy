const mongoose= require('mongoose');

const userSchema= new mongoose.Schema({
    userName: {type: String, required: true,},
    email: {type: String, required: true, unique: true,},
    role: {type: String, enum: ['مستخدم','صيدلي', 'admin'], default: 'مستخدم'},
    address: {type: String, required: true,},
    password: {type: String, required: true,},
    isLOggedIn:{type: Boolean, default: false,},
    pharmacyId: {type: mongoose.Schema.Types.ObjectId, ref: 'Pharmacies'}
},{ timestamps: true });

module.exports= mongoose.model('User', userSchema);