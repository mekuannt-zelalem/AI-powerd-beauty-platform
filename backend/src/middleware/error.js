const config = require('../config');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.code === '23505') {
    return res.status(409).json({ error: 'A record with these values already exists' });
  }
  if (err.code === '23503') {
    return res.status(400).json({ error: 'A referenced record does not exist' });
  }
  if (err.name === 'MulterError') {
    return res.status(400).json({ error: err.message });
  }
  const status = err.status || 500;
  if (status >= 500 && config.env !== 'test') console.error(err);
  const body = { error: status >= 500 ? 'Internal server error' : err.message };
  if (err.details) body.details = err.details;
  return res.status(status).json(body);
}

const notFoundHandler = (req, res) => res.status(404).json({ error: 'Route not found' });

module.exports = { errorHandler, notFoundHandler };
