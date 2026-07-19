const isAuthenticated = (req, res, next) => {
    if (req.session && req.session.userId) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized. Please log in.' });
    }
};

const isCoach = async (req, res, next) => {
    try {
        const User = require('../models/User');
        const user = await User.findById(req.session.userId);

        if (user && user.role === 'coach') {
            next();
        } else {
            res.status(403).json({ error: 'Access denied. Coach only.' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
};

module.exports = { isAuthenticated, isCoach };
