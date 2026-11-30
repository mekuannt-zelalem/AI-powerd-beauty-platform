const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const config = require('./config');
const { errorHandler, notFoundHandler } = require('./middleware/error');
const { recommendationsRouter, rulesRouter } = require('./routes/recommendations');

const app = express();

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
if (config.env === 'development') app.use(morgan('dev'));

if (config.env !== 'test') {
  app.use('/api/auth', rateLimit({
    windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false,
  }));
}

app.use('/uploads', express.static(path.resolve(config.uploadDir), { maxAge: '7d' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));

app.use('/api/recommendations', recommendationsRouter);
app.use('/api/rules', rulesRouter);
app.use('/api/analyses', require('./routes/analyses'));
app.use('/api/looks', require('./routes/looks'));
app.use('/api/users', require('./routes/users'));
app.use('/api/collections', require('./routes/collections'));
app.use('/api/salons', require('./routes/salons'));
app.use('/api/appointments', require('./routes/appointments'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/uploads', require('./routes/uploads'));

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
