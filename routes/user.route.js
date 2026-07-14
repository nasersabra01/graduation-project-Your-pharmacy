const express = require('express');
const router = express.Router();

const userControler = require('../controllers/user.controler');

// post - register user handel
router.post('/userRegister', userControler.userRegister);

module.exports=  router;
