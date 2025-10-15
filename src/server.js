const { app } = require('./index');

const port = process.env.PORT || 3000;

const server = app.listen(port, () => {
  console.log(`Server (manual start) listening on port ${port}`);
});

process.on('SIGINT', () => {
  server.close(() => process.exit(0));
});

module.exports = server;
