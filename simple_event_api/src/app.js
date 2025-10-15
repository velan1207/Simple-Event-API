const express = require('express');
const bodyParser = require('body-parser');
const db = require('./db');
const Joi = require('joi');
db.init();

const app = express();
app.use(bodyParser.json());

const path = require('path');

// Serve static frontend
app.use(express.static(path.join(__dirname, '..', 'public')));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));

// Schemas
const userSchema = Joi.object({ name: Joi.string().required(), email: Joi.string().email().required() });
const eventSchema = Joi.object({ title: Joi.string().required(), start_at: Joi.date().iso().required(), end_at: Joi.date().iso().optional(), location: Joi.string().required(), capacity: Joi.number().integer().min(1).max(1000).required() });

// Create user
app.post('/api/users', (req, res) => {
  const { error, value } = userSchema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });
  try {
    const info = db.createUser({ name: value.name, email: value.email });
    return res.status(201).json({ id: info.id });
  } catch (e) {
    if (e.message === 'Email exists') return res.status(400).json({ error: 'Email already exists' });
    return res.status(500).json({ error: e.message });
  }
});

// Create event
app.post('/api/events', (req, res) => {
  const { error, value } = eventSchema.validate(req.body);
  if (error) return res.status(400).json({ error: error.message });
  try {
    const info = db.createEvent({ title: value.title, start_at: value.start_at, end_at: value.end_at || null, location: value.location, capacity: value.capacity });
    return res.status(201).json({ id: info.id });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});

// Get event details
app.get('/api/events/:id', (req, res) => {
  const id = Number(req.params.id);
  const event = db.getEvent(id);
  if (!event) return res.status(404).json({ error: 'Event not found' });
  const userIds = db.getRegistrationsForEvent(id);
  const users = userIds.map(uid => db.getUser(uid)).filter(Boolean);
  return res.json({ ...event, registrations: users });
});

// Register for event
app.post('/api/events/:id/register', (req, res) => {
  const eventId = Number(req.params.id);
  const { user_id } = req.body;
  if (!user_id) return res.status(400).json({ error: 'user_id is required' });

  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const now = new Date();
  if (new Date(event.start_at) < now) return res.status(400).json({ error: 'Cannot register for past events' });

  const count = db.prepare('SELECT COUNT(*) as cnt FROM registrations WHERE event_id = ?').get(eventId).cnt;
  if (count >= event.capacity) return res.status(400).json({ error: 'Event is full' });

  try {
    const info = db.register(user_id, eventId);
    return res.status(201).json({ id: info.id });
  } catch (e) {
    if (e.code === 'DUP') return res.status(400).json({ error: 'User already registered' });
    if (e.code === 'FULL') return res.status(400).json({ error: 'Event is full' });
    if (e.code === 'PAST') return res.status(400).json({ error: 'Cannot register for past events' });
    return res.status(500).json({ error: e.message });
  }
});

// Cancel registration
app.post('/api/events/:id/cancel', (req, res) => {
  const eventId = Number(req.params.id);
  const { user_id } = req.body;
  if (!user_id) return res.status(400).json({ error: 'user_id is required' });
  const reg = db.prepare('SELECT * FROM registrations WHERE event_id = ? AND user_id = ?').get(eventId, user_id);
  if (!reg) return res.status(400).json({ error: 'User is not registered for this event' });
  try { db.cancelRegistration(user_id, eventId); } catch (e) { return res.status(400).json({ error: 'User is not registered for this event' }); }
  return res.json({ success: true });
});

// List upcoming events
app.get('/api/events/upcoming', (req, res) => {
  const events = db.listUpcoming();
  return res.json(events);
});

// Stats
app.get('/api/events/:id/stats', (req, res) => {
  const id = Number(req.params.id);
  const event = db.getEvent(id);
  if (!event) return res.status(404).json({ error: 'Event not found' });
  const count = db.getRegistrationsForEvent(id).length;
  const remaining = event.capacity - count;
  const percent = Math.round((count / event.capacity) * 10000) / 100;
  return res.json({ total_registrations: count, remaining_capacity: remaining, percent_used: isNaN(percent) ? 0 : percent });
});

module.exports = app;
