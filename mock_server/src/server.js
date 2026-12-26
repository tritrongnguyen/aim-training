require('dotenv').config();
const { createApp } = require('./app');

// PORT must come from .env or the environment. There is no silent default.
const port = process.env.PORT;
if (!port) {
  console.error('Missing PORT. Add PORT=<number> to .env');
  process.exit(1);
}

createApp().listen(Number(port), () => {
  console.log(`mock-server listening on port ${port}`);
});
