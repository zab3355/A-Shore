require('dotenv').config();
const express = require('express');
const cors = require('cors'); 
const path = require('path');
const mongoose = require('mongoose');
const compression = require('compression');
const session = require('express-session')
const router = require("./router");
const bodyParser = require('body-parser');
const redis = require('redis');
const RedisStore = require('connect-redis')(session);
const url = require('url');
//https://daveceddia.com/deploy-react-express-app-heroku/
const app = express();
app.disable('x-powered-by');
// SECURITY: trust the nginx reverse proxy so secure cookies / req.ip work.
app.set('trust proxy', 1);

// SECURITY: only allow the known front-end origin(s) instead of '*'.
const allowedOrigins = (process.env.CORS_ORIGINS || 'https://ashore.zabrown.com,http://localhost:4200')
    .split(',').map((o) => o.trim()).filter(Boolean);
app.use(cors({
    origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
    credentials: true,
}));

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET === 'YourSessionSecret') {
    // SECURITY: refuse to sign sessions with a missing or placeholder secret.
    console.error('SESSION_SECRET must be set to a strong random value');
    process.exit(1);
}

const dbURL = process.env.MONGODB_URI || 'mongodb://localhost/theShore'

// mongoose setup
const mongooseOptions = {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    useFindAndModify: false,
};

mongoose.connect(dbURL, mongooseOptions, (err) => {
    if (err) {
        throw err;
    }
});

// REDIS
let redisURL = {
    hostname: process.env.REDIS_HOSTNAME,
    port: process.env.REDIS_PORT,
};
let redisPASS = process.env.REDIS_PASSWORD;

// for heroku
const passIndex = 1;
if (process.env.REDISCLOUD_URL) {
    redisURL = url.parse(process.env.REDISCLOUD_URL);
    redisPASS = redisURL.auth.split(':')[passIndex];
}

const redisClient = redis.createClient({
    host: redisURL.hostname,
    port: redisURL.port,
    password: redisPASS,
});


// Serve static files from the React app
app.use(express.static(path.join(__dirname, '../A-Shore')));
app.use(compression());
// SECURITY: extended:false stops qs from turning `id[$ne]=x` into
// a Mongo operator object (NoSQL injection); also cap body size.
app.use(bodyParser.urlencoded({
  extended: false,
  limit: '20kb',
}));
app.use(bodyParser.json({ limit: '20kb' }));


app.use(session({
    key: 'sessionid',
    store: new RedisStore({
      client: redisClient,
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
}));

// SECURITY: removed the manual 'Access-Control-Allow-Origin: *' middleware;
// the cors() config above handles pre-flight for allowed origins only.

// Put all API endpoints under '/api'
router(app);

const port = process.env.PORT || 5000;
app.listen(port);

console.log(`Password generator listening on ${port}`);
