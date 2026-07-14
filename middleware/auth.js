

const isAuth= (req, res, next) => {
    if(req.session.pharmId){
        return next();
    }

    res.redirect('/login');
}

module.exports = { isAuth };