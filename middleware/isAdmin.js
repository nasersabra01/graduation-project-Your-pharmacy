const isAdmin = async (req, res, next) => {
    try {
        if (!req.session.userId) {
            return res.redirect('/login');
        }

        if (req.session.role !== 'admin') {
            return res.status(403).send('Access Denied');
        }

        next();

    } catch (error) {
        console.error(error);
        res.status(500).send('Server Error');
    }
};

module.exports = isAdmin;