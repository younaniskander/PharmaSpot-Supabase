/**
 * Global Error Handling Middleware
 */
const errorHandler = (err, req, res, next) => {
    console.error(`[Error] ${req.method} ${req.url}:`, err);

    const status = err.status || 500;
    const message = err.message || 'Internal Server Error';

    res.status(status).json({
        error: true,
        status,
        message: process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : message,
        timestamp: new Date().toISOString()
    });
};

module.exports = errorHandler;
