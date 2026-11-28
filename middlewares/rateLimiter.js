const rateLimit = require('express-rate-limit');

// 1. General Limiter: For general browsing across the app
const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 100, // Limit each IP to 100 requests per window
    standardHeaders: 'draft-8', // Returns rate limit info in standard headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    message: {
        status: 429,
        error: 'Too many requests from this IP, please try again after 15 minutes.'
    }
});

// 2. Auth Limiter: Stricter limit to protect /login & /register from brute-force attacks
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 10, // Max 10 attempts per 15 minutes per IP
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: 'Too many login/registration attempts. Please try again after 15 minutes.'
});

// 3. URL Creation Limiter: Protects database from spam URL generation
const createUrlLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    limit: 30, // Max 30 short links per hour per IP
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        status: 429,
        error: 'You have created too many short URLs. Please wait an hour before trying again.'
    }
});

module.exports = {
    globalLimiter,
    authLimiter,
    createUrlLimiter
};