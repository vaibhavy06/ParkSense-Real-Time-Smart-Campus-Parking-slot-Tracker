import winston from 'winston';

export const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp({
      format: 'YYYY-MM-DD HH:mm:ss',
    }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
  ),
  defaultMeta: { service: 'parksense-api' },
  transports: [
    // File transports require a writable filesystem — skip them on serverless (Vercel)
    ...(process.env.VERCEL
      ? []
      : [
          new winston.transports.File({ filename: 'logs/error.log', level: 'error' as const }),
          new winston.transports.File({ filename: 'logs/combined.log' }),
        ]),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
  ],
});
