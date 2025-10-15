const request = require('supertest');

let app, server, knex;

beforeAll(async () => {
  // Global setup (tests/jest.setup.js) handles schema creation and seeding.
  ({ app, server } = require('../src/index'));
  knex = require('../src/db');
});

afterAll(async () => {
  await knex.destroy();
  if (server && server.close) server.close();
});

test('cancel registration, list upcoming, stats endpoints', async () => {
  // create user
  const u = await request(app).post('/api/users').send({ name: 'Charlie', email: 'charlie@example.com' });
  expect(u.statusCode).toBe(201);
  const userId = u.body.id;

  // create event in near future
  const start = new Date(Date.now() + 3600000).toISOString();
  const ev = await request(app).post('/api/events').send({ title: 'Cancelable Event', start_at: start, location: 'Z Hall', capacity: 2 });
  expect(ev.statusCode).toBe(201);
  const eventId = ev.body.id;

  // register
  const r1 = await request(app).post(`/api/events/${eventId}/register`).send({ user_id: userId });
  expect(r1.statusCode).toBe(201);

  // stats should show 1 registration
  const stats = await request(app).get(`/api/events/${eventId}/stats`);
  expect(stats.statusCode).toBe(200);
  expect(stats.body.total_registrations).toBe(1);

  // cancel
  const cancel = await request(app).post(`/api/events/${eventId}/cancel`).send({ user_id: userId });
  expect(cancel.statusCode).toBe(200);

  // cancel again should fail
  const cancel2 = await request(app).post(`/api/events/${eventId}/cancel`).send({ user_id: userId });
  expect(cancel2.statusCode).toBe(400);

  // upcoming list should include events sorted by date then location
  const list = await request(app).get('/api/events/upcoming');
  expect(list.statusCode).toBe(200);
  expect(Array.isArray(list.body.events)).toBe(true);
  // ensure sorting: each next start_at >= previous
  for (let i = 1; i < list.body.events.length; i++) {
    const prev = new Date(list.body.events[i-1].start_at);
    const cur = new Date(list.body.events[i].start_at);
    expect(cur.getTime()).toBeGreaterThanOrEqual(prev.getTime());
  }
});
