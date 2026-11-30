const app = require('./app');
const config = require('./config');
const { migrate } = require('./db/migrate');

async function start() {
  if (process.env.AUTO_MIGRATE !== 'false') await migrate();
  app.listen(config.port, () => {
    console.log(`Beauty AR API listening on http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
