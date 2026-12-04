// Vercel serverless entry point — exposes the Express app as a function.
// Long-running services (Socket.io, cron, simulation) are intentionally
// excluded; reservation expiry is handled lazily per-request instead.
import app from '../src/app';

export default app;
