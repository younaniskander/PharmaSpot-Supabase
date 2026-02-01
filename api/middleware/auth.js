const jwt = require('jsonwebtoken');

/**
 * Authentication Middleware
 * Protects routes by verifying JWT tokens
 */
const auth = (req, res, next) => {
    const token = req.header('X-Access-Token') || req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
        return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
        req.user = decoded;
        next();
    } catch (ex) {
        res.status(400).json({ error: 'Invalid token.' });
    }
};

/**
 * Role-based Authorization Middleware
 */
const checkPermission = (permission) => {
    return (req, res, next) => {
        if (!req.user || !req.user[permission]) {
            return res.status(403).json({ error: 'Forbidden. Insufficient permissions.' });
        }
        next();
    };
};

module.exports = { auth, checkPermission };
