import { Response } from 'express';
import prisma from '../services/db';
import { AuthenticatedRequest } from '../middleware/auth';

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

// GET /api/dashboard/summary — real-time campus snapshot for any authenticated user
export const getSummary = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const today = startOfToday();

    const [slots, todayLogs, activeReservations, zones] = await Promise.all([
      prisma.slot.findMany({ select: { status: true, isDisabled: true } }),
      prisma.entryLog.findMany({
        where: { timestamp: { gte: today } },
        select: { action: true },
      }),
      prisma.reservation.count({
        where: { status: 'ACTIVE', expiresAt: { gt: new Date() } },
      }),
      prisma.zone.findMany({
        include: { slots: { select: { status: true, isDisabled: true } } },
      }),
    ]);

    const total = slots.length;
    const available = slots.filter((s) => s.status === 'AVAILABLE' && !s.isDisabled).length;
    const occupied = slots.filter((s) => s.status === 'OCCUPIED').length;
    const reserved = slots.filter((s) => s.status === 'RESERVED').length;
    const disabled = slots.filter((s) => s.status === 'DISABLED' || s.isDisabled).length;

    const todayEntries = todayLogs.filter((l) => l.action === 'ENTRY').length;
    const todayExits = todayLogs.filter((l) => l.action === 'EXIT').length;

    return res.json({
      totalSlots: total,
      available,
      occupied,
      reserved,
      disabled,
      occupancyRate: Math.round(((occupied + reserved) / (total || 1)) * 100),
      todayEntries,
      todayExits,
      activeReservations,
      zones: zones.map((z) => ({
        id: z.id,
        name: z.name,
        totalSlots: z.totalSlots,
        available: z.slots.filter((s) => s.status === 'AVAILABLE' && !s.isDisabled).length,
        occupied: z.slots.filter((s) => s.status === 'OCCUPIED').length,
        reserved: z.slots.filter((s) => s.status === 'RESERVED').length,
        disabled: z.slots.filter((s) => s.status === 'DISABLED' || s.isDisabled).length,
      })),
    });
  } catch (error: any) {
    console.error('getSummary error:', error);
    return res.status(500).json({ error: 'Internal server error building dashboard summary.' });
  }
};
