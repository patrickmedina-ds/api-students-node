import { createApp } from './app.js';
import { createDatabase } from './database.js';

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '0.0.0.0';
const database = createDatabase();
const app = createApp(database);

const server = app.listen(port, host, () => {
  console.log(`API Students ejecutándose en http://${host}:${port}`);
  console.log(`Prueba local: http://localhost:${port}/health`);
});

function shutdown(signal) {
  console.log(`\n${signal} recibido; cerrando la API...`);
  server.close(() => {
    database.close();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
