// Shared CORS origin policy for Express and Socket.io.
// Allows local dev, the legacy Vercel deployment, any *.vercel.app frontend,
// and extra origins listed in ALLOWED_ORIGINS (comma-separated).

const STATIC_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'https://client-livid-chi-74.vercel.app',
];

const EXTRA_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

export const isAllowedOrigin = (origin?: string): boolean => {
  // Non-browser clients (curl, server-to-server) send no Origin header
  if (!origin) return true;
  if (STATIC_ORIGINS.includes(origin) || EXTRA_ORIGINS.includes(origin)) return true;
  try {
    return new URL(origin).hostname.endsWith('.vercel.app');
  } catch {
    return false;
  }
};
