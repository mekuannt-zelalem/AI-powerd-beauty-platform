const {
  request, app, seed, login, futureDate,
} = require('./helpers');
const { pool } = require('../src/db');

let userToken;
let ownerToken;
let adminToken;

beforeAll(async () => {
  await seed();
  [userToken, ownerToken, adminToken] = await Promise.all([
    login('user@beautyar.et'), login('owner@beautyar.et'), login('admin@beautyar.et'),
  ]);
});

afterAll(() => pool.end());

const auth = (t) => ({ Authorization: `Bearer ${t}` });

describe('Auth (FR-01, FR-02)', () => {
  test('registers, rejects duplicates, logs in and returns profile', async () => {
    const body = { name: 'New Person', email: 'new@example.com', password: 'secret123' };
    const reg = await request(app).post('/api/auth/register').send(body);
    expect(reg.status).toBe(201);
    expect(reg.body.user.role).toBe('user');
    expect(reg.body.user).not.toHaveProperty('password_hash');

    const dup = await request(app).post('/api/auth/register').send(body);
    expect(dup.status).toBe(409);

    const me = await request(app).get('/api/auth/me').set(auth(reg.body.token));
    expect(me.body.user.email).toBe('new@example.com');
  });

  test('cannot self-register as admin', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({
        name: 'Bad', email: 'bad@example.com', password: 'secret123', role: 'admin',
      });
    expect(res.status).toBe(400);
  });

  test('rejects wrong password and short password', async () => {
    const wrong = await request(app).post('/api/auth/login').send({ email: 'user@beautyar.et', password: 'nope' });
    expect(wrong.status).toBe(401);
    const short = await request(app).post('/api/auth/register').send({ name: 'Xy', email: 'x@y.com', password: '123' });
    expect(short.status).toBe(400);
    expect(short.body.details[0].field).toBe('password');
  });

  test('forgot and reset password flow', async () => {
    const f = await request(app).post('/api/auth/forgot-password').send({ email: 'new@example.com' });
    const token = new URL(f.body.resetLink).searchParams.get('token');
    const r = await request(app).post('/api/auth/reset-password').send({ token, password: 'brandnew123' });
    expect(r.status).toBe(200);
    const again = await request(app).post('/api/auth/reset-password').send({ token, password: 'brandnew123' });
    expect(again.status).toBe(400);
    const l = await request(app).post('/api/auth/login').send({ email: 'new@example.com', password: 'brandnew123' });
    expect(l.status).toBe(200);
  });

  test('protected routes require a token and the right role', async () => {
    expect((await request(app).get('/api/looks')).status).toBe(401);
    expect((await request(app).get('/api/admin/users').set(auth(userToken))).status).toBe(403);
    expect((await request(app).get('/api/admin/users').set(auth(adminToken))).status).toBe(200);
  });
});

describe('Product catalog (FR-18, FR-19)', () => {
  test('lists and filters by category and search', async () => {
    const all = await request(app).get('/api/products');
    expect(all.body.products.length).toBeGreaterThan(30);
    const lips = await request(app).get('/api/products?category=lipstick');
    expect(lips.body.products.every((p) => p.category === 'lipstick')).toBe(true);
    const q = await request(app).get('/api/products?q=hoops');
    expect(q.body.products.length).toBe(2);
    const bad = await request(app).get('/api/products?category=shoes');
    expect(bad.status).toBe(400);
  });

  test('admin can create, edit and deactivate; others cannot', async () => {
    const product = {
      name: 'Test Gloss', category: 'lipstick', shadeHex: '#AA2244', shadeName: 'Test', price: 100,
    };
    expect((await request(app).post('/api/products').set(auth(userToken)).send(product)).status).toBe(403);
    const created = await request(app).post('/api/products').set(auth(adminToken)).send(product);
    expect(created.status).toBe(201);
    const bad = await request(app).post('/api/products').set(auth(adminToken)).send({ ...product, shadeHex: 'red' });
    expect(bad.status).toBe(400);
    const { id } = created.body.product;
    const upd = await request(app).put(`/api/products/${id}`).set(auth(adminToken)).send({ price: 150 });
    expect(upd.body.product.price).toBe(150);
    await request(app).delete(`/api/products/${id}`).set(auth(adminToken)).expect(200);
    const list = await request(app).get('/api/products?q=Test Gloss');
    expect(list.body.products).toHaveLength(0);
    const adminList = await request(app).get('/api/products?q=Test Gloss&includeInactive=true').set(auth(adminToken));
    expect(adminList.body.products).toHaveLength(1);
  });
});

describe('Recommendations (FR-13, FR-20)', () => {
  test('returns makeup, accessories and hairstyles, specific rules first', async () => {
    const res = await request(app).get('/api/recommendations?faceShape=heart&skinTone=brown');
    expect(res.status).toBe(200);
    expect(res.body.makeup[0].matchedOn).toEqual({ faceShape: 'heart', skinTone: 'brown' });
    expect(res.body.accessories.length).toBeGreaterThan(0);
    expect(res.body.hairstyles.length).toBeGreaterThan(0);
    expect(res.body.makeup.some((m) => m.category === 'lipstick' && m.product.shadeHex)).toBe(true);
  });

  test('validates input', async () => {
    expect((await request(app).get('/api/recommendations')).status).toBe(400);
    expect((await request(app).get('/api/recommendations?faceShape=triangle')).status).toBe(400);
  });

  test('admin rule changes affect recommendations immediately', async () => {
    const rule = {
      faceShape: 'oval', skinTone: 'dark', itemType: 'hairstyle', value: 'Bantu knots', priority: 9,
    };
    const noTarget = await request(app).post('/api/rules').set(auth(adminToken)).send({ ...rule, faceShape: null, skinTone: null });
    expect(noTarget.status).toBe(400);
    const created = await request(app).post('/api/rules').set(auth(adminToken)).send(rule);
    expect(created.status).toBe(201);
    let rec = await request(app).get('/api/recommendations?faceShape=oval&skinTone=dark');
    expect(rec.body.hairstyles[0].value).toBe('Bantu knots');
    await request(app).put(`/api/rules/${created.body.rule.id}`).set(auth(adminToken)).send({ isActive: false }).expect(200);
    rec = await request(app).get('/api/recommendations?faceShape=oval&skinTone=dark');
    expect(rec.body.hairstyles.map((h) => h.value)).not.toContain('Bantu knots');
  });
});

describe('Face analyses (FR-11, FR-12, NFR-03)', () => {
  test('stores labels only and returns latest', async () => {
    const res = await request(app).post('/api/analyses').set(auth(userToken))
      .send({
        faceShape: 'oval', confidence: 0.82, skinTone: 'brown', ita: -12.5, image: 'data:...',
      });
    expect(res.status).toBe(201);
    expect(res.body.analysis).not.toHaveProperty('image');
    const latest = await request(app).get('/api/analyses/latest').set(auth(userToken));
    expect(latest.body.analysis.face_shape).toBe('oval');
  });
});

describe('Looks, collections and sharing (FR-15–FR-17)', () => {
  let lookId;
  test('saves a look into a new collection', async () => {
    const res = await request(app).post('/api/looks').set(auth(userToken)).send({
      name: 'Date night',
      faceShape: 'oval',
      skinTone: 'brown',
      items: [{ productId: 3, shadeHex: '#B5162B', intensity: 0.8 }, { productId: 29, shadeHex: '#C8A951', intensity: 1 }],
      newCollectionName: 'Evening',
    });
    expect(res.status).toBe(201);
    expect(res.body.look.items).toHaveLength(2);
    expect(res.body.look.collection_ids).toHaveLength(1);
    lookId = res.body.look.id;
  });

  test('rejects empty looks and unknown products', async () => {
    expect((await request(app).post('/api/looks').set(auth(userToken)).send({ name: 'x', items: [] })).status).toBe(400);
    const bad = await request(app).post('/api/looks').set(auth(userToken))
      .send({ name: 'x', items: [{ productId: 9999, shadeHex: '#000000', intensity: 0.5 }] });
    expect(bad.status).toBe(400);
  });

  test('manages collections', async () => {
    const c = await request(app).post('/api/collections').set(auth(userToken)).send({ name: 'Wedding' });
    expect(c.status).toBe(201);
    await request(app).post(`/api/collections/${c.body.collection.id}/looks`).set(auth(userToken)).send({ lookId }).expect(201);
    const filtered = await request(app).get(`/api/looks?collectionId=${c.body.collection.id}`).set(auth(userToken));
    expect(filtered.body.looks).toHaveLength(1);
    await request(app).delete(`/api/collections/${c.body.collection.id}/looks/${lookId}`).set(auth(userToken)).expect(204);
    const list = await request(app).get('/api/collections').set(auth(userToken));
    expect(list.body.collections.find((x) => x.name === 'Wedding').look_count).toBe(0);
  });

  test('other users cannot access the look; share link works publicly', async () => {
    expect((await request(app).get(`/api/looks/${lookId}`).set(auth(ownerToken))).status).toBe(404);
    const share = await request(app).post(`/api/looks/${lookId}/share`).set(auth(userToken));
    const pub = await request(app).get(`/api/looks/shared/${share.body.shareToken}`);
    expect(pub.status).toBe(200);
    expect(pub.body.look).not.toHaveProperty('user_id');
    expect(pub.body.look.ownerName).toBe('Hana');
    await request(app).delete(`/api/looks/${lookId}/share`).set(auth(userToken)).expect(204);
    expect((await request(app).get(`/api/looks/shared/${share.body.shareToken}`)).status).toBe(404);
  });
});

describe('Salons and appointments (FR-21–FR-25)', () => {
  test('directory shows only approved salons and supports filters', async () => {
    const all = await request(app).get('/api/salons');
    expect(all.body.salons.map((s) => s.name)).not.toContain('Addis Brow Bar');
    const nails = await request(app).get('/api/salons?serviceType=nails');
    expect(nails.body.salons.length).toBe(2);
    const pending = await request(app).get('/api/salons/4');
    expect(pending.status).toBe(404);
  });

  test('owner manages profile and services; other owners cannot', async () => {
    const owner2 = await login('owner2@beautyar.et');
    expect((await request(app).put('/api/salons/1').set(auth(owner2)).send({ phone: '1' })).status).toBe(403);
    const upd = await request(app).put('/api/salons/1').set(auth(ownerToken)).send({ phone: '+251 900 000 000' });
    expect(upd.body.salon.phone).toBe('+251 900 000 000');
    const svc = await request(app).post('/api/salons/1/services').set(auth(ownerToken))
      .send({
        name: 'Henna Art', type: 'other', price: 300, durationMin: 30,
      });
    expect(svc.status).toBe(201);
    const pf = await request(app).post('/api/salons/1/portfolio').set(auth(ownerToken))
      .send({ url: 'https://example.com/a.jpg', caption: 'Henna' });
    expect(pf.status).toBe(201);
  });

  test('full appointment lifecycle with notifications', async () => {
    const date = futureDate(5);
    const past = await request(app).post('/api/appointments').set(auth(userToken))
      .send({
        salonId: 1, serviceId: 1, date: '2020-01-01', time: '10:00',
      });
    expect(past.status).toBe(400);
    const wrongSvc = await request(app).post('/api/appointments').set(auth(userToken))
      .send({
        salonId: 1, serviceId: 7, date, time: '10:00',
      });
    expect(wrongSvc.status).toBe(400);
    const suspended = await request(app).post('/api/appointments').set(auth(userToken))
      .send({
        salonId: 4, serviceId: 13, date, time: '10:00',
      });
    expect(suspended.status).toBe(400);

    const created = await request(app).post('/api/appointments').set(auth(userToken))
      .send({
        salonId: 1, serviceId: 1, date, time: '10:00', note: 'Gold theme',
      });
    expect(created.status).toBe(201);
    expect(created.body.appointment.status).toBe('pending');
    const { id } = created.body.appointment;

    const dup = await request(app).post('/api/appointments').set(auth(userToken))
      .send({
        salonId: 1, serviceId: 1, date, time: '10:00',
      });
    expect(dup.status).toBe(409);

    const ownerNotes = await request(app).get('/api/notifications').set(auth(ownerToken));
    expect(ownerNotes.body.notifications[0].message).toMatch(/New appointment request/);

    const owner2 = await login('owner2@beautyar.et');
    expect((await request(app).patch(`/api/appointments/${id}/respond`).set(auth(owner2)).send({ action: 'accept' })).status).toBe(403);

    const list = await request(app).get('/api/appointments/salon').set(auth(ownerToken));
    expect(list.body.appointments.some((a) => a.id === id)).toBe(true);

    const newDate = futureDate(6);
    const resched = await request(app).patch(`/api/appointments/${id}/respond`).set(auth(ownerToken))
      .send({ action: 'reschedule', proposedDate: newDate, proposedTime: '14:30' });
    expect(resched.body.appointment.status).toBe('rescheduled');

    const accepted = await request(app).patch(`/api/appointments/${id}/accept-proposal`).set(auth(userToken));
    expect(accepted.body.appointment.status).toBe('confirmed');
    expect(accepted.body.appointment.date).toBe(newDate);
    expect(accepted.body.appointment.time).toBe('14:30');

    const again = await request(app).patch(`/api/appointments/${id}/respond`).set(auth(ownerToken)).send({ action: 'decline' });
    expect(again.status).toBe(400);

    const cancel = await request(app).patch(`/api/appointments/${id}/cancel`).set(auth(userToken));
    expect(cancel.body.appointment.status).toBe('cancelled');

    const mine = await request(app).get('/api/appointments/mine').set(auth(userToken));
    expect(mine.body.appointments[0].status).toBe('cancelled');
    const userNotes = await request(app).get('/api/notifications').set(auth(userToken));
    expect(userNotes.body.unread).toBeGreaterThanOrEqual(1);
  });
});

describe('Administration (FR-25)', () => {
  test('approves salons and suspends users', async () => {
    const approve = await request(app).patch('/api/admin/salons/4/status').set(auth(adminToken)).send({ status: 'approved' });
    expect(approve.body.salon.status).toBe('approved');
    expect((await request(app).get('/api/salons/4')).status).toBe(200);

    const users = await request(app).get('/api/admin/users?q=new@example').set(auth(adminToken));
    const target = users.body.users[0];
    await request(app).patch(`/api/admin/users/${target.id}`).set(auth(adminToken)).send({ isActive: false }).expect(200);
    const l = await request(app).post('/api/auth/login').send({ email: 'new@example.com', password: 'brandnew123' });
    expect(l.status).toBe(401);

    const stats = await request(app).get('/api/admin/stats').set(auth(adminToken));
    expect(stats.body.stats.approved_salons).toBe(4);
  });
});
