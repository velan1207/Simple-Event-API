async function api(path, method = 'GET', body) {
  const opts = { method, headers: {} };
  if (body) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  const res = await fetch(path, opts);
  const text = await res.text();
  try { return { status: res.status, body: JSON.parse(text) }; } catch(e) { return { status: res.status, body: text }; }
}

let selectedEventId = null;

async function loadEvents() {
  const r = await api('/api/events/upcoming');
  const list = document.getElementById('events');
  list.innerHTML = '';
  const events = r.body.events || r.body;
  events.forEach(e => {
    const li = document.createElement('li');
    li.textContent = `${e.id}: ${e.title} @ ${e.start_at} (${e.location}) [cap:${e.capacity}]`;
    li.onclick = () => selectEvent(e.id);
    list.appendChild(li);
  });
}

async function selectEvent(id) {
  selectedEventId = id;
  const r = await api(`/api/events/${id}`);
  document.getElementById('eventDetails').textContent = JSON.stringify(r.body, null, 2);
}

async function createUser() {
  const name = document.getElementById('userName').value;
  const email = document.getElementById('userEmail').value;
  const r = await api('/api/users', 'POST', { name, email });
  document.getElementById('result').textContent = JSON.stringify(r, null, 2);
}

async function createEvent() {
  const title = document.getElementById('eventTitle').value;
  const start_at = document.getElementById('eventStart').value;
  const location = document.getElementById('eventLocation').value;
  const capacity = Number(document.getElementById('eventCapacity').value);
  const r = await api('/api/events', 'POST', { title, start_at, location, capacity });
  document.getElementById('result').textContent = JSON.stringify(r, null, 2);
  await loadEvents();
}

async function register() {
  const uid = Number(document.getElementById('actionUserId').value);
  if (!selectedEventId) { alert('Select event'); return; }
  const r = await api(`/api/events/${selectedEventId}/register`, 'POST', { user_id: uid });
  document.getElementById('result').textContent = JSON.stringify(r, null, 2);
}

async function cancel() {
  const uid = Number(document.getElementById('actionUserId').value);
  if (!selectedEventId) { alert('Select event'); return; }
  const r = await api(`/api/events/${selectedEventId}/cancel`, 'POST', { user_id: uid });
  document.getElementById('result').textContent = JSON.stringify(r, null, 2);
}

async function stats() {
  if (!selectedEventId) { alert('Select event'); return; }
  const r = await api(`/api/events/${selectedEventId}/stats`);
  document.getElementById('result').textContent = JSON.stringify(r, null, 2);
}

window.onload = async () => {
  document.getElementById('createUser').onclick = createUser;
  document.getElementById('createEvent').onclick = createEvent;
  document.getElementById('registerBtn').onclick = register;
  document.getElementById('cancelBtn').onclick = cancel;
  document.getElementById('statsBtn').onclick = stats;
  await loadEvents();
};
