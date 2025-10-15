require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const eventsRouter = require('./routes/events');
const usersRouter = require('./routes/users');

const app = express();
app.use(bodyParser.json());

// Root informational endpoint
app.get('/', (req, res) => {
  res.json({
    service: 'Event Management API',
    description: 'Use /api/* endpoints. See README for details.',
    endpoints: [
      { method: 'POST', path: '/api/users' },
      { method: 'POST', path: '/api/events' },
      { method: 'GET', path: '/api/events/:id' },
      { method: 'POST', path: '/api/events/:id/register' },
      { method: 'POST', path: '/api/events/:id/cancel' },
      { method: 'GET', path: '/api/events/upcoming' },
      { method: 'GET', path: '/api/events/:id/stats' }
    ]
  });
});

app.use('/api/events', eventsRouter);
app.use('/api/users', usersRouter);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

const port = process.env.PORT || 3000;
let server;
if (process.env.NODE_ENV !== 'test') {
  server = app.listen(port, () => console.log(`Server listening on port ${port}`));
}

module.exports = { app, server };
