import prisma from '../services/db';
import { invalidateCache } from '../services/redis';

// Serverless-safe replacement for the cron auto-release job:
// expires overdue ACTIVE reservations and frees their slots on demand.
export const expireOverdueReservations = async () => {
  try {
    const expired = await prisma.reservation.findMany({
      where: { status: 'ACTIVE', expiresAt: { lt: new Date() } },
      include: { slot: true },
    });

    for (const res of expired) {
      await prisma.$transaction(async (tx) => {
        await tx.reservation.update({
          where: { id: res.id },
          data: { status: 'EXPIRED' },
        });
        if (res.slot.status === 'RESERVED') {
          await tx.slot.update({
            where: { id: res.slotId },
            data: { status: 'AVAILABLE' },
          });
        }
      });
      await invalidateCache('parksense:slots');
      await invalidateCache('parksense:zones');
    }
  } catch (err) {
    console.error('[expire] Failed to release overdue reservations:', err);
  }
};
