const request = require('supertest');

let app, server, knex;

beforeAll(async () => {
  // Global setup (tests/jest.setup.js) handles schema creation and seeding.
  // Import app and db after schema is created
  ({ app, server } = require('../src/index'));
  knex = require('../src/db');
});

afterAll(async () => {
  await knex.destroy();
  if (server && server.close) server.close();
});

test('create user -> create event -> register user', async () => {
  const userRes = await request(app).post('/api/users').send({ name: 'Test User', email: 'testuser@example.com' });
  expect(userRes.statusCode).toBe(201);
  const userId = userRes.body.id;

  const eventRes = await request(app).post('/api/events').send({ title: 'Test Event', start_at: new Date(Date.now() + 3600000).toISOString(), location: 'X', capacity: 10 });
  expect(eventRes.statusCode).toBe(201);
  const eventId = eventRes.body.id;

  const regRes = await request(app).post(`/api/events/${eventId}/register`).send({ user_id: userId });
  expect(regRes.statusCode).toBe(201);

  // duplicate registration should fail
  const dup = await request(app).post(`/api/events/${eventId}/register`).send({ user_id: userId });
  expect(dup.statusCode).toBe(400);
});
