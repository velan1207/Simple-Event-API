const knex = require('../db');
const Joi = require('joi');

const eventSchema = Joi.object({
  title: Joi.string().required(),
  start_at: Joi.date().iso().required(),
  end_at: Joi.date().iso().optional(),
  location: Joi.string().required(),
  capacity: Joi.number().integer().min(1).max(1000).required(),
  created_by: Joi.number().integer().optional()
});

async function createEvent(req, res, next) {
  try {
    // Simple admin check: header X-User-Id must reference an admin user
    const requester = req.header('X-User-Id');
    if (!requester) return res.status(401).json({ error: 'X-User-Id header required' });
    const user = await knex('users').where({ id: Number(requester) }).first();
    if (!user || !user.is_admin) return res.status(403).json({ error: 'Admin privileges required' });

    const { error, value } = eventSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.message });

    // Insert and normalize returning value across DBs (Postgres returns [{id}],
    // sqlite may return number or empty - handle both)
    const inserted = await knex('events').insert(value).returning('id');
    let id;
    if (Array.isArray(inserted)) {
      // could be [ { id: 1 } ] or [1]
      if (inserted.length > 0) {
        const first = inserted[0];
        id = typeof first === 'object' ? first.id : first;
      }
    } else if (typeof inserted === 'number' || typeof inserted === 'string') {
      id = inserted;
    }

    // Fallback: query by unique combination (title + start_at) to find id
    if (!id) {
      const row = await knex('events').where({ title: value.title, start_at: value.start_at }).first();
      id = row && row.id;
    }

    return res.status(201).json({ id });
  } catch (err) {
    next(err);
  }
}

async function getEvent(req, res, next) {
  try {
    const id = Number(req.params.id);
    const event = await knex('events').where({ id }).first();
    if (!event) return res.status(404).json({ error: 'Event not found' });

    const users = await knex('registrations')
      .join('users', 'registrations.user_id', 'users.id')
      .where('registrations.event_id', id)
      .select('users.id', 'users.name', 'users.email');

    return res.json({ ...event, registrations: users });
  } catch (err) {
    next(err);
  }
}

// Custom comparator: date asc then location alpha
function eventComparator(a, b) {
  const da = new Date(a.start_at);
  const db = new Date(b.start_at);
  if (da < db) return -1;
  if (da > db) return 1;
  return a.location.localeCompare(b.location);
}

async function listUpcoming(req, res, next) {
  try {
    const now = new Date();
    let { page = 1, limit = 10 } = req.query;
    page = Number(page) || 1;
    limit = Number(limit) || 10;

    const all = await knex('events').where('start_at', '>', now).select('*');
    all.sort(eventComparator);
    const start = (page - 1) * limit;
    const paged = all.slice(start, start + limit);
    return res.json({ page, limit, total: all.length, events: paged });
  } catch (err) {
    next(err);
  }
}

async function register(req, res, next) {
  try {
    const eventId = Number(req.params.id);
    const { user_id } = req.body;
    if (!user_id) return res.status(400).json({ error: 'user_id is required' });

    // Check event exists
    const event = await knex('events').where({ id: eventId }).first();
    if (!event) return res.status(404).json({ error: 'Event not found' });

    const now = new Date();
    if (new Date(event.start_at) < now) return res.status(400).json({ error: 'Cannot register for past events' });

    // Use transaction to guard against races
    const result = await knex.transaction(async trx => {
      // lock event row
      const locked = await trx('events').where({ id: eventId }).forUpdate().first();
      if (!locked) throw { status: 404, message: 'Event not found' };

      const existing = await trx('registrations').where({ user_id, event_id: eventId }).first();
      if (existing) throw { status: 400, message: 'User already registered' };

      const count = await trx('registrations').where({ event_id: eventId }).count('id as cnt').first();
      const registered = Number(count.cnt || 0);
      if (registered >= locked.capacity) throw { status: 400, message: 'Event is full' };

      const [id] = await trx('registrations').insert({ user_id, event_id: eventId }).returning('id');
      return id;
    });

    return res.status(201).json({ id: result[0] || result });
  } catch (err) {
    next(err);
  }
}

async function cancel(req, res, next) {
  try {
    const eventId = Number(req.params.id);
    const { user_id } = req.body;
    if (!user_id) return res.status(400).json({ error: 'user_id is required' });

    // Use transaction for cancellation to be safe
    const result = await knex.transaction(async trx => {
      const existing = await trx('registrations').where({ user_id, event_id: eventId }).first();
      if (!existing) throw { status: 400, message: 'User is not registered for this event' };
      await trx('registrations').where({ id: existing.id }).del();
      return true;
    });

    return res.json({ success: !!result });
  } catch (err) {
    next(err);
  }
}

async function stats(req, res, next) {
  try {
    const eventId = Number(req.params.id);
    const event = await knex('events').where({ id: eventId }).first();
    if (!event) return res.status(404).json({ error: 'Event not found' });

    const count = await knex('registrations').where({ event_id: eventId }).count('id as cnt').first();
    const registered = Number(count.cnt || 0);
    const remaining = event.capacity - registered;
    const percent = event.capacity === 0 ? 0 : Math.round((registered / event.capacity) * 10000) / 100;

    return res.json({ total_registrations: registered, remaining_capacity: remaining, percent_used: percent });
  } catch (err) {
    next(err);
  }
}

module.exports = { createEvent, getEvent, listUpcoming, register, cancel, stats };
