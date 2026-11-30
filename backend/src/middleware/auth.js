const jwt = require('jsonwebtoken');
const config = require('../config');
const { query } = require('../db');
const { unauthorized, forbidden } = require('../utils/errors');

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

async function loadUser(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw unauthorized('Invalid or expired token');
  }
  const { rows } = await query(
    'SELECT id, name, email, role, is_active FROM users WHERE id = $1',
    [payload.sub],
  );
  const user = rows[0];
  if (!user || !user.is_active) throw unauthorized('Account not found or suspended');
  return user;
}

// Attaches req.user when a valid token is present; never rejects anonymous requests.
const optionalAuth = (req, res, next) => {
  loadUser(req).then((user) => { req.user = user; next(); }).catch(() => next());
};

const requireAuth = (req, res, next) => {
  loadUser(req)
    .then((user) => {
      if (!user) return next(unauthorized());
      req.user = user;
      return next();
    })
    .catch(next);
};

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return next(unauthorized());
  if (!roles.includes(req.user.role)) return next(forbidden());
  return next();
};

module.exports = {
  signToken, optionalAuth, requireAuth, requireRole,
};
