const knexConfig = require('../knexfile');
const env = process.env.NODE_ENV || 'development';

let knex;
if (env === 'test') {
	// Use in-memory SQLite for tests to avoid requiring Postgres during CI/local tests
		knex = require('knex')({
			client: 'sqlite3',
			connection: { filename: ':memory:' },
			useNullAsDefault: true,
			migrations: { directory: knexConfig.development.migrations.directory },
			seeds: { directory: knexConfig.development.seeds.directory }
		});
} else {
	knex = require('knex')(knexConfig.development);
}

module.exports = knex;
