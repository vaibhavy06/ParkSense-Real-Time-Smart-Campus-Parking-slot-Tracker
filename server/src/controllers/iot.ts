import { Response } from 'express';
import crypto from 'crypto';
import prisma from '../services/db';
import { AuthenticatedRequest } from '../middleware/auth';
import { invalidateCache } from '../services/redis';
import { emitSlotUpdate } from '../services/socket';
import { logger } from '../utils/logger';

const STALE_THRESHOLD_MS = 10 * 60 * 1000; // readings older than 10 minutes are ignored
const HEARTBEAT_ONLINE_MS = 2 * 60 * 1000; // device considered online if seen within 2 minutes

const hashKey = (key: string) => crypto.createHash('sha256').update(key).digest('hex');

interface DeviceAuthResult {
  device: any | null;
  error?: string;
}

// Resolve a device by deviceId + apiKey. Falls back to the shared IOT_MASTER_KEY env var
// (used by the bundled simulator) mapped onto any registered device.
const authenticateDevice = async (deviceId: string, apiKey: string): Promise<DeviceAuthResult> => {
  const device = await prisma.sensorDevice.findUnique({ where: { deviceId } });
  if (!device) {
    return { device: null, error: 'Unknown device. Register the device before sending telemetry.' };
  }

  const masterKey = process.env.IOT_MASTER_KEY;
  const keyOk =
    (apiKey && hashKey(apiKey) === device.apiKeyHash) ||
    (masterKey && apiKey === masterKey);

  if (!keyOk) {
    return { device: null, error: 'Invalid device API key.' };
  }

  return { device };
};

// POST /api/iot/slot-update
// Body: { deviceId, slotId (slotCode or id), occupied, timestamp?, apiKey }
export const slotUpdate = async (req: any, res: Response) => {
  try {
    const { deviceId, slotId, occupied, timestamp, apiKey } = req.body || {};

    if (!deviceId || slotId === undefined || occupied === undefined || !apiKey) {
      return res.status(400).json({
        error: 'Required fields: deviceId, slotId, occupied, apiKey.',
      });
    }

    if (typeof occupied !== 'boolean') {
      return res.status(400).json({ error: '"occupied" must be a boolean.' });
    }

    const { device, error } = await authenticateDevice(String(deviceId), String(apiKey));
    if (!device) {
      return res.status(401).json({ error });
    }

    // Stale reading guard: ignore telemetry older than the threshold
    if (timestamp) {
      const readingTime = new Date(timestamp).getTime();
      if (!isNaN(readingTime) && Date.now() - readingTime > STALE_THRESHOLD_MS) {
        return res.status(200).json({
          message: 'Stale reading ignored.',
          ignored: true,
          reason: 'timestamp older than 10 minutes',
        });
      }
    }

    // Resolve slot by internal id or human slotCode ("A-01")
    const slot = await prisma.slot.findFirst({
      where: { OR: [{ id: String(slotId) }, { slotCode: String(slotId).toUpperCase() }] },
    });

    if (!slot) {
      return res.status(404).json({ error: `Slot "${slotId}" not found.` });
    }

    const targetStatus = occupied ? 'OCCUPIED' : 'AVAILABLE';

    // Idempotent: nothing to do if already in the reported state
    if (slot.status === targetStatus) {
      await prisma.sensorDevice.update({
        where: { id: device.id },
        data: { lastHeartbeat: new Date(), lastSeenAt: new Date(), isOnline: true },
      });
      return res.json({ message: 'State unchanged.', slotId: slot.id, status: slot.status });
    }

    // A RESERVED slot must not be flipped by a sensor until the hold is resolved.
    if (slot.status === 'RESERVED' && !occupied) {
      // Sensor reports empty but a hold exists: keep RESERVED, just log heartbeat.
      await prisma.sensorDevice.update({
        where: { id: device.id },
        data: { lastHeartbeat: new Date(), lastSeenAt: new Date(), isOnline: true },
      });
      return res.json({
        message: 'Slot has an active reservation hold; vacancy not applied.',
        slotId: slot.id,
        status: slot.status,
      });
    }

    const action = occupied ? 'ENTRY' : 'EXIT';

    await prisma.$transaction(async (tx) => {
      await tx.slot.update({
        where: { id: slot.id },
        data: { status: targetStatus },
      });

      await tx.entryLog.create({
        data: {
          slotId: slot.id,
          vehicleNo: `SENSOR-${device.deviceId}`,
          action,
        },
      });

      // If a car physically left, release any lingering active reservation hold
      if (!occupied) {
        await tx.reservation.updateMany({
          where: { slotId: slot.id, status: 'ACTIVE' },
          data: { status: 'EXPIRED' },
        });
      }
    });

    await prisma.sensorDevice.update({
      where: { id: device.id },
      data: { lastHeartbeat: new Date(), lastSeenAt: new Date(), isOnline: true },
    });

    await invalidateCache('parksense:slots');
    await invalidateCache('parksense:zones');
    await emitSlotUpdate(slot.id, targetStatus);

    logger.info(`IoT update: device=${device.deviceId} slot=${slot.slotCode} -> ${targetStatus}`);

    return res.json({
      message: `Slot ${slot.slotCode} marked ${targetStatus}.`,
      slotId: slot.id,
      slotCode: slot.slotCode,
      status: targetStatus,
    });
  } catch (error: any) {
    logger.error(`iot slotUpdate error: ${error.message}`);
    return res.status(500).json({ error: 'Internal server error processing sensor update.' });
  }
};

// GET /api/iot/devices (admin)
export const listDevices = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const devices = await prisma.sensorDevice.findMany({
      include: {
        slot: { select: { id: true, slotCode: true, status: true } },
      },
      orderBy: { deviceId: 'asc' },
    });

    const now = Date.now();
    return res.json(
      devices.map((d) => ({
        ...d,
        apiKeyHash: undefined, // never expose key material
        isOnline: d.lastHeartbeat ? now - d.lastHeartbeat.getTime() < HEARTBEAT_ONLINE_MS : false,
      }))
    );
  } catch (error: any) {
    return res.status(500).json({ error: 'Internal server error listing devices.' });
  }
};

// GET /api/iot/health (admin)
export const deviceHealth = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const devices = await prisma.sensorDevice.findMany();
    const now = Date.now();
    const online = devices.filter(
      (d) => d.lastHeartbeat && now - d.lastHeartbeat.getTime() < HEARTBEAT_ONLINE_MS
    ).length;

    return res.json({
      totalDevices: devices.length,
      onlineDevices: online,
      offlineDevices: devices.length - online,
      heartbeatWindowSeconds: HEARTBEAT_ONLINE_MS / 1000,
    });
  } catch (error: any) {
    return res.status(500).json({ error: 'Internal server error computing device health.' });
  }
};
