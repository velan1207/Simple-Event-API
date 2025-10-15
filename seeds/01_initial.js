exports.seed = async function(knex) {
  await knex('registrations').del();
  await knex('events').del();
  await knex('users').del();

  const [admin] = await knex('users').insert({ name: 'Admin', email: 'admin@example.com', is_admin: true }).returning('id');
  const [u1] = await knex('users').insert({ name: 'Alice', email: 'alice@example.com' }).returning('id');
  const [u2] = await knex('users').insert({ name: 'Bob', email: 'bob@example.com' }).returning('id');

  await knex('events').insert([
    { title: 'Future Event 1', start_at: new Date(Date.now() + 86400000), location: 'Hall A', capacity: 100, created_by: u1 },
    { title: 'Future Event 2', start_at: new Date(Date.now() + 172800000), location: 'Hall B', capacity: 50, created_by: admin }
  ]);
};
