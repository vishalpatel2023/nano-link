const Url = require('../models/url');
const QRCode = require('qrcode');

const generateShortCode = require('../utils/generateShortCode');

const { isValidUrl } = require('../utils/isValidUrl');

const createShortUrl = async (req, res) => {
    try {
        const domain = `${req.protocol}://${req.get('host')}`;

        let { originalUrl, customCode } = req.body;
        customCode = customCode ? customCode.trim() : '';

        originalUrl = isValidUrl(originalUrl);

        if (!originalUrl) {
            // return res.status(400).json({
            //     error: "Invalid URL provided. Please enter a valid website."
            // });
            if (!originalUrl) {
                return res.status(400).render('index', {
                    error: "Invalid URL provided. Please enter a valid website."
                });
            }
        }

        console.log("Updated URL: ", originalUrl);

        if (customCode) {
            if (!/^[a-zA-Z0-9_-]{3,30}$/.test(customCode)) {
                return res.status(400).render('index', {
                    error: "Custom alias must be 3-30 characters (letters, numbers, - or _)."
                });
            }

            // avoid conflict with app routes
            const reserved = ['login', 'register', 'logout', 'dashboard', 'analytics', 'delete', 'api'];
            if (reserved.includes(customCode.toLowerCase())) {
                return res.status(400).render('index', {
                    error: "That alias is reserved. Try another one."
                });
            }

            const existingAlias = await Url.findOne({ shortCode: customCode });
            if (existingAlias) {
                return res.status(409).render('index', {
                    error: "This custom alias is already taken."
                });
            }
        }

        // if same url exist in database just return it from there do not create new shortcode
        const existingUrl = !customCode ? await Url.findOne({ originalUrl, createdBy: req.user.id }) : null;

        if (existingUrl) {
            return res.render('result', {
                shortCode: existingUrl.shortCode,
                domain: domain
            });
        }

        let shortCode = customCode;

        if (!shortCode) {
            do {
                shortCode = generateShortCode();
            } while (await Url.findOne({ shortCode }));
        }

        // console.log("Updated URL: ",shortCode);

        const url = await Url.create({
            originalUrl,
            shortCode,
            createdBy: req.user.id
        });

        const shortUrl = `${domain}/${shortCode}`;
        const qrCode = await QRCode.toDataURL(shortUrl);

        res.render('result', {
            shortCode: shortCode,
            domain: domain,
            qrCode: qrCode //qr added
        });

        // res.status(201).json(url);
        // console.log("ese dekhoooo: ",url.shortCode);
        // res.render('result', {
        //     shortCode: url.shortCode,
        //     domain: domain
        // });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).render('index', {
                error: "This custom alias is already taken."
            });
        }
        res.status(500).json({
            message: error.message
        });
    }
};

const redirectUrl = async (req, res) => {
    console.log("Trying");
    try {
        const { shortCode } = req.params;

        //console.log("SHort code is: ",shortCode);

        const url = await Url.findOne({ shortCode });

        //debugging 
        //console.log("Here url is: ",url);

        if (!url) {
            return res.status(404).json({
                message: 'URL not found Hmmm'
            });
        }

        //console.log("Hello see this: ",url);

        url.clicks += 1;
        if (!url.clickHistory) {
            url.clickHistory = [];
        }
        // Get browser information
        const userAgent = req.get('user-agent') || '';

        let browser = 'Unknown';

        if (userAgent.includes('Edg')) {
            browser = 'Edge';
        } else if (userAgent.includes('Chrome')) {
            browser = 'Chrome';
        } else if (userAgent.includes('Firefox')) {
            browser = 'Firefox';
        } else if (userAgent.includes('Safari')) {
            browser = 'Safari';
        }

        // Get referrer domain
        const referer = req.get('referer');

        let referrer = 'Direct';

        if (referer) {
            try {
                const referrerUrl = new URL(referer);
                referrer = referrerUrl.hostname;
            } catch (error) {
                referrer = 'Unknown';
            }
        }

        // Store click information
        url.clickHistory.push({
            browser,
            referrer
        });


        await url.save();
        console.log(url);

        res.redirect(url.originalUrl);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

module.exports = {
    createShortUrl,
    redirectUrl
};