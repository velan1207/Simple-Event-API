/**
 * Add is_admin column to users (timestamped later)
 */
exports.up = async function(knex) {
  await knex.schema.alterTable('users', table => {
    table.boolean('is_admin').notNullable().defaultTo(false);
  });
};

exports.down = async function(knex) {
  await knex.schema.alterTable('users', table => {
    table.dropColumn('is_admin');
  });
};
