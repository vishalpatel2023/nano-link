const express = require('express');
const router = express.Router();
const { createUrlLimiter } = require('../middlewares/rateLimiter');

const { createShortUrl, redirectUrl } = require('../controllers/urlController');
const { requireAuth } = require('../middlewares/auth'); // <-- MIDDLEWARE

router.post('/shorten', requireAuth, createUrlLimiter, createShortUrl);

router.get('/:shortCode', redirectUrl);

module.exports = router;
