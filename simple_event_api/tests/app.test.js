const request = require('supertest');
const { init, db } = require('../src/db');
let app;

beforeAll(() => {
  init();
  app = require('../src/app');
});

afterAll(() => {
  try { db.close(); } catch (e) {}
});

test('full flow: create user, create event, register, duplicate, cancel, upcoming, stats', async () => {
  const u = await request(app).post('/api/users').send({ name: 'T1', email: 't1@example.com' });
  expect(u.statusCode).toBe(201);
  const userId = u.body.id;

  const ev = await request(app).post('/api/events').send({ title: 'E1', start_at: new Date(Date.now()+3600000).toISOString(), location: 'L', capacity: 2 });
  expect(ev.statusCode).toBe(201);
  const eventId = ev.body.id;

  const r = await request(app).post(`/api/events/${eventId}/register`).send({ user_id: userId });
  expect(r.statusCode).toBe(201);

  const dup = await request(app).post(`/api/events/${eventId}/register`).send({ user_id: userId });
  expect(dup.statusCode).toBe(400);

  const cancel = await request(app).post(`/api/events/${eventId}/cancel`).send({ user_id: userId });
  expect(cancel.statusCode).toBe(200);

  const list = await request(app).get('/api/events/upcoming');
  expect(list.statusCode).toBe(200);
  expect(Array.isArray(list.body)).toBe(true);

  const stats = await request(app).get(`/api/events/${eventId}/stats`);
  expect(stats.statusCode).toBe(200);
});
