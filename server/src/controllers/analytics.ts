import { Request, Response } from 'express';
import prisma from '../services/db';

// All analytics are computed from real EntryLog records and live slot state.
// No simulated or randomized values are returned.

const DAY_MS = 24 * 60 * 60 * 1000;

// GET /api/analytics/occupancy
// Reconstructs occupancy for each of the last 24 hours:
//   occupancy(t) = occupiedNow - entriesAfter(t) + exitsAfter(t)
// which is exact as long as the EntryLog table is the source of truth.
export const getHourlyOccupancy = async (req: Request, res: Response) => {
  try {
    const now = new Date();
    const windowStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const [logs, occupiedNow, totalSlots] = await Promise.all([
      prisma.entryLog.findMany({
        where: { timestamp: { gte: windowStart } },
        select: { action: true, timestamp: true },
      }),
      prisma.slot.count({ where: { status: 'OCCUPIED' } }),
      prisma.slot.count({ where: { isDisabled: false } }),
    ]);

    const data = [];
    for (let i = 23; i >= 0; i--) {
      const bucketEnd = new Date(now.getTime() - i * 60 * 60 * 1000);
      bucketEnd.setMinutes(0, 0, 0);
      if (i === 0) bucketEnd.setTime(now.getTime()); // current partial hour uses "now"

      const time = new Date(bucketEnd.getTime() - 60 * 60 * 1000);
      const hourStr = `${String(time.getHours()).padStart(2, '0')}:00`;

      let entriesAfter = 0;
      let exitsAfter = 0;
      for (const log of logs) {
        if (log.timestamp.getTime() > bucketEnd.getTime()) {
          if (log.action === 'ENTRY') entriesAfter++;
          else exitsAfter++;
        }
      }

      const occupiedSlots = Math.max(
        0,
        Math.min(totalSlots, occupiedNow - entriesAfter + exitsAfter)
      );
      const occupancyPercent = Math.round((occupiedSlots / (totalSlots || 1)) * 100);

      data.push({
        time: hourStr,
        occupancy: occupancyPercent,
        capacity: 100,
      });
    }

    return res.json(data);
  } catch (error: any) {
    console.error('getHourlyOccupancy error:', error);
    return res.status(500).json({ error: 'Internal server error while compiling hourly occupancy.' });
  }
};

// GET /api/analytics/peak
// Real weekday x hour entry intensity for the last 28 days.
// value = average entries per occurrence of that weekday/hour, normalized to % of total slots.
export const getPeakHours = async (req: Request, res: Response) => {
  try {
  const since = new Date(Date.now() - 28 * DAY_MS);

    const [logs, totalSlots] = await Promise.all([
      prisma.entryLog.findMany({
        where: { action: 'ENTRY', timestamp: { gte: since } },
        select: { timestamp: true },
      }),
      prisma.slot.count({ where: { isDisabled: false } }),
    ]);

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const cells: { day: string; hour: number; value: number }[] = [];

    // Count entries per (weekday, hour)
    const counts: Record<string, number> = {};
    const weekdayOccurrences: Record<number, number> = {};

    // Count how many of each weekday occurred in the window
    const cursor = new Date(since);
    while (cursor.getTime() <= Date.now()) {
      weekdayOccurrences[cursor.getDay()] = (weekdayOccurrences[cursor.getDay()] || 0) + 1;
      cursor.setDate(cursor.getDate() + 1);
    }

    for (const log of logs) {
      const key = `${log.timestamp.getDay()}-${log.timestamp.getHours()}`;
      counts[key] = (counts[key] || 0) + 1;
    }

    for (let day = 0; day < 7; day++) {
      const occurrences = weekdayOccurrences[day] || 1;
      for (let hour = 0; hour < 24; hour++) {
        const count = counts[`${day}-${hour}`] || 0;
        const avgPerDay = count / occurrences;
        const value = Math.min(100, Math.round((avgPerDay / (totalSlots || 1)) * 100));
        cells.push({ day: dayNames[day], hour, value });
      }
    }

    return res.json(cells);
  } catch (error: any) {
    console.error('getPeakHours error:', error);
    return res.status(500).json({ error: 'Internal server error while compiling peak occupancy.' });
  }
};

// GET /api/analytics/trends
// Real daily ENTRY/EXIT counts for the last 30 days.
export const getDailyTrends = async (req: Request, res: Response) => {
  try {
    const since = new Date(Date.now() - 30 * DAY_MS);
    const logs = await prisma.entryLog.findMany({
      where: { timestamp: { gte: since } },
      select: { action: true, timestamp: true },
    });

    const byDate: Record<string, { entries: number; exits: number }> = {};
    for (let i = 29; i >= 0; i--) {
      const d = new Date(Date.now() - i * DAY_MS);
      const key = d.toDateString();
      byDate[key] = { entries: 0, exits: 0 };
    }

    for (const log of logs) {
      const key = log.timestamp.toDateString();
      if (!byDate[key]) continue;
      if (log.action === 'ENTRY') byDate[key].entries++;
      else byDate[key].exits++;
    }

    const data = Object.entries(byDate).map(([key, v]) => ({
      date: new Date(key).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      entries: v.entries,
      exits: v.exits,
    }));

    return res.json(data);
  } catch (error: any) {
    console.error('getDailyTrends error:', error);
    return res.status(500).json({ error: 'Internal server error while compiling daily trends.' });
  }
};

// GET /api/analytics/zones
// Real utilization + 7-day entry counts + average dwell time per zone.
export const getZoneUtilization = async (req: Request, res: Response) => {
  try {
    const weekAgo = new Date(Date.now() - 7 * DAY_MS);
    const monthAgo = new Date(Date.now() - 30 * DAY_MS);

    const [zones, weekLogs, monthLogs] = await Promise.all([
      prisma.zone.findMany({ include: { slots: { select: { id: true, status: true, isDisabled: true } } } }),
      prisma.entryLog.findMany({
        where: { action: 'ENTRY', timestamp: { gte: weekAgo } },
        select: { slotId: true },
      }),
      prisma.entryLog.findMany({
        where: { timestamp: { gte: monthAgo } },
        select: { slotId: true, action: true, timestamp: true },
        orderBy: { timestamp: 'asc' },
      }),
    ]);

    const slotZoneMap = new Map<string, string>();
    for (const z of zones) {
      for (const s of z.slots) slotZoneMap.set(s.id, z.id);
    }

    // weekly entries per zone
    const weeklyEntriesByZone = new Map<string, number>();
    for (const log of weekLogs) {
      const zoneId = slotZoneMap.get(log.slotId);
      if (zoneId) weeklyEntriesByZone.set(zoneId, (weeklyEntriesByZone.get(zoneId) || 0) + 1);
    }

    // average dwell time: pair each ENTRY with the next EXIT on the same slot
    const durationsByZone = new Map<string, number[]>();
    const openEntry = new Map<string, number>(); // slotId -> entry timestamp ms
    for (const log of monthLogs) {
      const zoneId = slotZoneMap.get(log.slotId);
      if (!zoneId) continue;
      const t = log.timestamp.getTime();
      if (log.action === 'ENTRY') {
        openEntry.set(log.slotId, t);
      } else {
        const start = openEntry.get(log.slotId);
        if (start !== undefined && t > start) {
          const mins = (t - start) / 60000;
          const arr = durationsByZone.get(zoneId) || [];
          arr.push(mins);
          durationsByZone.set(zoneId, arr);
        }
        openEntry.delete(log.slotId);
      }
    }

    const summary = zones.map((zone) => {
      const totalSlots = zone.slots.length;
      const occupiedSlots = zone.slots.filter((s) => s.status === 'OCCUPIED').length;
      const reservedSlots = zone.slots.filter((s) => s.status === 'RESERVED').length;

      const utilizationPercent = Math.round(
        ((occupiedSlots + reservedSlots) / (totalSlots || 1)) * 100
      );

      const durations = durationsByZone.get(zone.id) || [];
      const avgDuration = durations.length
        ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
        : 0;

      return {
        zoneName: zone.name,
        totalSlots,
        utilizationRate: utilizationPercent,
        weeklyEntries: weeklyEntriesByZone.get(zone.id) || 0,
        avgDurationMinutes: avgDuration,
      };
    });

    return res.json(summary);
  } catch (error: any) {
    console.error('getZoneUtilization error:', error);
    return res.status(500).json({ error: 'Internal server error while compiling zone utilization.' });
  }
};
