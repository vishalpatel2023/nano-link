// const dns = require('dns');
// dns.setServers(['8.8.8.8', '8.8.4.4']);  //this is for local only (because of college proxy dns problem😔)

const express = require('express');
const connectDB = require('./config/db');
const dotenv = require('dotenv');
const path = require('path');

const jwt = require('jsonwebtoken');
const User = require('./models/user');

const urlRoutes = require('./routes/urlRoutes');
const urlController = require('./controllers/urlController');
const userRoutes = require('./routes/userRoutes');
const cookieParser = require('cookie-parser');
const { globalLimiter } = require('./middlewares/rateLimiter');

dotenv.config();

// connectDB();

const app = express();
app.set('trust proxy', 1); //for render deployemenet (because all requests are behine same proxy server (rate limiting false positive))

app.use(globalLimiter);

app.set('view engine', 'ejs');

app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

app.use(express.json());
app.use(cookieParser());

// global middleware to pass user data to all EJS views
app.use(async (req, res, next) => {
    const token = req.cookies.jwt;
    if (token) {
        jwt.verify(token, process.env.JWT_SECRET, async (err, decodedToken) => {
            if (err) {
                res.locals.user = null;
                next();
            } else {
                // email ko DB se nikaalo
                let user = await User.findById(decodedToken.id);
                res.locals.user = user;
                next();
            }
        });
    } else {
        res.locals.user = null;
        next();
    }
});

app.use('/', userRoutes);

app.use('/api/url', urlRoutes);

app.get('/:shortCode', urlController.redirectUrl);

// app.listen(process.env.PORT,()=>{
//     console.log(`project is running on ${process.env.PORT} \n`);
// });

// app.listen(process.env.PORT, '127.0.0.1', () => {
//     console.log(`project is running on http://127.0.0.1:${process.env.PORT}`);
// });


const PORT = process.env.PORT || 3000;

console.log("URI Check:", process.env.MONGO_URI ? "Variable exists!" : " UNDEFINED - RENDER IS NOT SEEING IT"); //render ke liye

connectDB()
    .then(() => {
        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server is running on port ${PORT}`);
        });
    })
    .catch((err) => {
        console.error("DB connection failed:", err);
    });