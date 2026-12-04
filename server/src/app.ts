import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import apiRouter from './routes/api';
import { logger } from './utils/logger';
import { isAllowedOrigin } from './utils/corsOrigin';

const app = express();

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

export default app;
