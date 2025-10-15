// Simple in-memory DB using JS objects. Not for production; used to avoid native deps.
let nextUserId = 1;
let nextEventId = 1;
let nextRegId = 1;

const users = new Map();
const events = new Map();
const registrations = new Map();

function init() {
  nextUserId = 1; nextEventId = 1; nextRegId = 1;
  users.clear(); events.clear(); registrations.clear();
  // Seed sample data
  const adminId = createUser({ name: 'Admin', email: 'admin@example.com' }).id;
  const aId = createUser({ name: 'Alice', email: 'alice@example.com' }).id;
  const bId = createUser({ name: 'Bob', email: 'bob@example.com' }).id;
  createEvent({ title: 'Future Event 1', start_at: new Date(Date.now()+86400000).toISOString(), location: 'Hall A', capacity: 100, created_by: aId });
  createEvent({ title: 'Future Event 2', start_at: new Date(Date.now()+172800000).toISOString(), location: 'Hall B', capacity: 50, created_by: adminId });
}

function createUser({ name, email }) {
  // unique by email
  for (const u of users.values()) if (u.email === email) throw new Error('Email exists');
  const id = nextUserId++;
  users.set(id, { id, name, email });
  return { id };
}

function createEvent({ title, start_at, end_at, location, capacity, created_by }) {
  const id = nextEventId++;
  events.set(id, { id, title, start_at, end_at: end_at || null, location, capacity, created_by: created_by || null });
  return { id };
}

function getEvent(id) { return events.get(id); }
function getUser(id) { return users.get(id); }

function listUpcoming() {
  const now = new Date();
  const arr = Array.from(events.values()).filter(e => new Date(e.start_at) > now);
  arr.sort((a,b) => { const da=new Date(a.start_at), db=new Date(b.start_at); if (da<db) return -1; if (da>db) return 1; return a.location.localeCompare(b.location); });
  return arr;
}

function register(user_id, event_id) {
  // duplicates
  for (const r of registrations.values()) if (r.user_id === user_id && r.event_id === event_id) { const err = new Error('User already registered'); err.code = 'DUP'; throw err; }
  // capacity
  const event = events.get(event_id);
  if (!event) { const err = new Error('Event not found'); err.code = 'NOEVENT'; throw err; }
  const regCount = Array.from(registrations.values()).filter(r => r.event_id === event_id).length;
  if (regCount >= event.capacity) { const err = new Error('Event is full'); err.code = 'FULL'; throw err; }
  if (new Date(event.start_at) < new Date()) { const err = new Error('Past event'); err.code = 'PAST'; throw err; }
  const id = nextRegId++;
  registrations.set(id, { id, user_id, event_id, created_at: new Date().toISOString() });
  return { id };
}

function cancelRegistration(user_id, event_id) {
  for (const [k,v] of registrations.entries()) if (v.user_id===user_id && v.event_id===event_id) { registrations.delete(k); return true; }
  const err = new Error('Not registered'); err.code = 'NOTREG'; throw err;
}

function getRegistrationsForEvent(event_id) {
  return Array.from(registrations.values()).filter(r => r.event_id === event_id).map(r => r.user_id);
}

module.exports = { init, createUser, createEvent, getEvent, getUser, listUpcoming, register, cancelRegistration, getRegistrationsForEvent };
