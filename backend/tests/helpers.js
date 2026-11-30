const request = require('supertest');
const app = require('../src/app');
const { seed, DEMO_PASSWORD } = require('../src/db/seed');

async function login(email) {
  const res = await request(app).post('/api/auth/login').send({ email, password: DEMO_PASSWORD });
  if (res.status !== 200) throw new Error(`login failed for ${email}: ${res.status}`);
  return res.body.token;
}

function futureDate(days = 3) {
  const d = new Date(Date.now() + days * 86400000);
  return d.toISOString().slice(0, 10);
}

module.exports = {
  request, app, seed, login, futureDate,
};
