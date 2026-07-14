const mongoose= require('mongoose');

const userSchema= new mongoose.Schema({
    userName: {type: String, equired: true,},
    email: {type: String, equired: true, nique: true,},
    role: {type: String, num: ['مستخدم','صيدلي'], efault: 'مستخدم'},
    address: {type: String, equired: true,},
    password: {type: String, equired: true,},
    isLOggedIn:{type: Boolean, efault: false,}
},{ timestamps: true });

module.exports= mongoose.model('User', userSchema);