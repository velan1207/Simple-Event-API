const knex = require('../src/db');
const seed = require('../seeds/01_initial');

module.exports = async () => {
  // Programmatically create schema to avoid relying on migration filenames.
  // Drop in reverse order
  await knex.schema.dropTableIfExists('registrations');
  await knex.schema.dropTableIfExists('events');
  await knex.schema.dropTableIfExists('users');

  await knex.schema.createTable('users', table => {
    table.increments('id').primary();
    table.string('name').notNullable();
    table.string('email').notNullable().unique();
    table.boolean('is_admin').notNullable().defaultTo(false);
    table.timestamps(true, true);
  });

  await knex.schema.createTable('events', table => {
    table.increments('id').primary();
    table.string('title').notNullable();
    table.timestamp('start_at').notNullable();
    table.timestamp('end_at');
    table.string('location').notNullable();
    table.integer('capacity').notNullable();
    table.integer('created_by').references('id').inTable('users').onDelete('SET NULL');
    table.timestamps(true, true);
  });

  await knex.schema.createTable('registrations', table => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.integer('event_id').notNullable().references('id').inTable('events').onDelete('CASCADE');
    table.unique(['user_id', 'event_id']);
    table.timestamp('created_at').defaultTo(knex.fn.now());
  });

  // Run seed to populate initial data
  if (seed && typeof seed.seed === 'function') {
    await seed.seed(knex);
  }
};
