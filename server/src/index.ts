import 'dotenv/config';
import { createServer } from 'http';
import app from './app';
import { initSocket } from './services/socket';
import { initCronJobs } from './utils/cron';
import { startSimulation } from './simulation/simulator';
import { logger } from './utils/logger';

import fs from 'fs';
import path from 'path';

// If running in production with SQLite and the persistent DB file doesn't exist, copy the seeded dev.db
if (process.env.NODE_ENV === 'production' && process.env.DATABASE_URL?.startsWith('file:')) {
  const dbPath = process.env.DATABASE_URL.replace('file:', '');
  const absoluteDbPath = path.isAbsolute(dbPath) ? dbPath : path.resolve(dbPath);

  if (!fs.existsSync(absoluteDbPath)) {
    console.log(`Persistent database not found at ${absoluteDbPath}. Copying seeded database...`);
    const seedDbPath = path.resolve(__dirname, '../prisma/dev.db');
    try {
      fs.mkdirSync(path.dirname(absoluteDbPath), { recursive: true });
      fs.copyFileSync(seedDbPath, absoluteDbPath);
      logger.info('Seeded database copied successfully!');
    } catch (err: any) {
      logger.error(`Failed to copy seeded database: ${err.message}`);
    }
  }
}

const httpServer = createServer(app);

// Initialize Socket.io
initSocket(httpServer);

const PORT = process.env.PORT || 5000;

// Initialize Background services
initCronJobs();
startSimulation();

// Start Server
httpServer.listen(PORT, () => {
  logger.info('====================================================');
  logger.info(` ParkSense Real-Time Server running on port ${PORT} `);
  logger.info('====================================================');
});

export default app;
