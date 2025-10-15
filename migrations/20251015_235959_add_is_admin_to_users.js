/**
 * Add is_admin column to users (ensure filename sorts after create migration)
 */
exports.up = async function(knex) {
  // No-op because initial migration now creates is_admin. Kept for compatibility.
  return Promise.resolve();
};

exports.down = async function(knex) {
  await knex.schema.alterTable('users', table => {
    table.dropColumn('is_admin');
  });
};
