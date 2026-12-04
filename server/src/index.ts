import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import apiRouter from './routes/api';
import { logger } from './utils/logger';
import { initSocket } from './services/socket';
import { initCronJobs } from './utils/cron';
import { startSimulation } from './simulation/simulator';

dotenv.config();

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

const app = express();
const httpServer = createServer(app);

// Initialize Socket.io
initSocket(httpServer);

const PORT = process.env.PORT || 5000;

// Security Middleware
app.use(helmet());

// Rate Limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500, // Limit each IP to 500 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP, please try again later.' },
});

// Enable CORS with credentials support (necessary for httpOnly cookies)
import { isAllowedOrigin } from './utils/corsOrigin';

app.use(
  cors({
    origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json());
app.use(cookieParser());

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`Incoming Request: ${req.method} ${req.url}`);
  next();
});

// Base Route
app.get('/', (req, res) => {
  res.send('ParkSense API is running in real-time...');
});

// Bind Unified API Router with rate limiter
app.use('/api', apiLimiter, apiRouter);

// Global Error Handler
import { ZodError } from 'zod';

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof ZodError) {
    const zodError = err as ZodError;
    logger.warn(`Validation Error on ${req.url}: ${JSON.stringify(zodError.issues)}`);
    return res.status(400).json({ error: 'Validation Error', details: zodError.issues });
  }

  logger.error(`Unhandled Error: ${err.message}`, { stack: err.stack });
  res.status(500).json({ error: 'Internal Server Error.' });
});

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
