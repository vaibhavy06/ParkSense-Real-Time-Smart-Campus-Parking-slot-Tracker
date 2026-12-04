// Production database bootstrap for hosted deploys (e.g. Render).
// 1. Pushes the Prisma schema to the configured DATABASE_URL.
// 2. Seeds demo data only when the database has no users yet,
//    so restarts/redeploys never wipe live data.
const { execSync } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');

console.log('[bootstrap] Applying database schema (prisma db push)...');
execSync('npx prisma db push --skip-generate', {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
});

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  try {
    const userCount = await prisma.user.count();
    if (userCount === 0) {
      console.log('[bootstrap] Empty database detected — running seed...');
      execSync('npx ts-node prisma/seed.ts', {
        cwd: root,
        stdio: 'inherit',
        env: process.env,
      });
      console.log('[bootstrap] Seed complete.');
    } else {
      console.log(`[bootstrap] Database already has ${userCount} users — skipping seed.`);
    }
  } finally {
    await prisma.$disconnect();
  }
})().catch((err) => {
  console.error('[bootstrap] Database bootstrap failed:', err);
  process.exit(1);
});
