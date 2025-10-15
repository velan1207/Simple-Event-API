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

test('admin can create event; non-admin cannot; upcoming pagination works', async () => {
  // get admin id
  const admins = await knex('users').where({ is_admin: true }).select('id');
  const adminId = admins[0].id;

  // admin create
  const start = new Date(Date.now() + 3600000).toISOString();
  const res = await request(app).post('/api/events').set('X-User-Id', adminId).send({ title: 'Admin Event', start_at: start, location: 'A', capacity: 10 });
  expect(res.statusCode).toBe(201);

  // non-admin create
  const u = await knex('users').where({ is_admin: false }).first();
  const res2 = await request(app).post('/api/events').set('X-User-Id', u.id).send({ title: 'Nope', start_at: start, location: 'B', capacity: 5 });
  expect(res2.statusCode).toBe(403);

  // pagination: request page 1 limit 1
  const pageRes = await request(app).get('/api/events/upcoming?page=1&limit=1');
  expect(pageRes.statusCode).toBe(200);
  expect(pageRes.body.events.length).toBeLessThanOrEqual(1);
});
