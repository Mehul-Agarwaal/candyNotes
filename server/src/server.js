import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { closeAll as closeAllSse } from './services/sse.service.js';

const app = createApp();
let server;

async function start() {
  try {
    await connectDB();
  } catch (err) {
    if (env.NODE_ENV === 'production') {
      console.error('Failed to connect to MongoDB:', err.message);
      process.exit(1);
    }
    console.warn('MongoDB connection failed (continuing in dev mode):', err.message);
  }

  server = app.listen(env.PORT, () => {
    console.log(`Server listening on http://localhost:${env.PORT}`);
  });
}

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  closeAllSse();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB().catch(() => {});
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start();
