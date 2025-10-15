const knex = require('../db');
const Joi = require('joi');

const userSchema = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required()
});

async function createUser(req, res, next) {
  try {
    const { error, value } = userSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.message });

    const inserted = await knex('users').insert(value).returning('id');
    let id;
    if (Array.isArray(inserted)) {
      const first = inserted[0];
      id = typeof first === 'object' ? first.id : first;
    } else if (typeof inserted === 'number' || typeof inserted === 'string') {
      id = inserted;
    }
    if (!id) {
      const row = await knex('users').where({ email: value.email }).first();
      id = row && row.id;
    }
    return res.status(201).json({ id });
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'Email already exists' });
    next(err);
  }
}

async function listUserRegistrations(req, res, next) {
  try {
    const userId = Number(req.params.id);
    const regs = await knex('registrations')
      .join('events', 'registrations.event_id', 'events.id')
      .where('registrations.user_id', userId)
      .select('events.*', 'registrations.created_at');

    return res.json(regs);
  } catch (err) {
    next(err);
  }
}

module.exports = { createUser, listUserRegistrations };
