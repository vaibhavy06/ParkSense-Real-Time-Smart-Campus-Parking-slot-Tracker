import { Request, Response } from 'express';
import prisma from '../services/db';
import { getCache, setCache, invalidateCache } from '../services/redis';
import { emitSlotUpdate } from '../services/socket';
import { expireOverdueReservations } from '../utils/expire';

export const getSlots = async (req: Request, res: Response) => {
  try {
    await expireOverdueReservations();
    const cacheKey = 'parksense:slots';
    const cachedSlots = await getCache(cacheKey);

    if (cachedSlots) {
      return res.json(JSON.parse(cachedSlots));
    }

    const slots = await prisma.slot.findMany({
      include: {
        zone: {
          select: {
            name: true,
            allowedRoles: true,
          },
        },
      },
      orderBy: {
        slotCode: 'asc',
      },
    });

    // Parse allowedRoles from comma-separated string to array
    const formattedSlots = slots.map((slot) => ({
      ...slot,
      zone: {
        ...slot.zone,
        allowedRoles: slot.zone.allowedRoles.split(','),
      },
    }));

    await setCache(cacheKey, JSON.stringify(formattedSlots), 5); // 5s TTL
    return res.json(formattedSlots);
  } catch (error: any) {
    console.error('getSlots error:', error);
    return res.status(500).json({ error: 'Internal server error while fetching slots.' });
  }
};

export const getSlotById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const slot = await prisma.slot.findUnique({
      where: { id },
      include: {
        zone: true,
        reservations: {
          where: { status: 'ACTIVE' },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true,
                vehicleNo: true,
              },
            },
          },
        },
      },
    });

    if (!slot) {
      return res.status(404).json({ error: 'Slot not found.' });
    }

    // Format allowedRoles as array
    const formattedSlot = {
      ...slot,
      zone: {
        ...slot.zone,
        allowedRoles: slot.zone.allowedRoles.split(','),
      },
    };

    return res.json(formattedSlot);
  } catch (error: any) {
    console.error('getSlotById error:', error);
    return res.status(500).json({ error: 'Internal server error while fetching slot details.' });
  }
};

export const getZones = async (req: Request, res: Response) => {
  try {
    const cacheKey = 'parksense:zones';
    const cachedZones = await getCache(cacheKey);

    if (cachedZones) {
      return res.json(JSON.parse(cachedZones));
    }

    const zones = await prisma.zone.findMany({
      include: {
        slots: true,
      },
      orderBy: {
        name: 'asc',
      },
    });

    const formattedZones = zones.map((zone) => {
      const slots = zone.slots;
      const total = zone.totalSlots;
      const available = slots.filter((s) => s.status === 'AVAILABLE').length;
      const occupied = slots.filter((s) => s.status === 'OCCUPIED').length;
      const reserved = slots.filter((s) => s.status === 'RESERVED').length;
      const disabled = slots.filter((s) => s.status === 'DISABLED' || s.isDisabled).length;

      return {
        id: zone.id,
        name: zone.name,
        totalSlots: total,
        allowedRoles: zone.allowedRoles.split(','),
        available,
        occupied,
        reserved,
        disabled,
      };
    });

    await setCache(cacheKey, JSON.stringify(formattedZones), 5); // 5s TTL
    return res.json(formattedZones);
  } catch (error: any) {
    console.error('getZones error:', error);
    return res.status(500).json({ error: 'Internal server error while fetching zones.' });
  }
};

export const updateZone = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { totalSlots, allowedRoles } = req.body;

    const zone = await prisma.zone.findUnique({
      where: { id },
      include: { slots: { select: { id: true } } },
    });
    if (!zone) {
      return res.status(404).json({ error: 'Zone not found.' });
    }

    const data: any = {};
    if (totalSlots !== undefined) {
      const parsed = parseInt(totalSlots, 10);
      if (isNaN(parsed) || parsed < zone.slots.length || parsed > 500) {
        return res.status(400).json({
          error: `totalSlots must be a number >= current slot count (${zone.slots.length}) and <= 500.`,
        });
      }
      data.totalSlots = parsed;
    }
    if (allowedRoles !== undefined) {
      const roles = String(allowedRoles).split(',').map((r: string) => r.trim().toUpperCase()).filter(Boolean);
      const validRoles = ['STUDENT', 'FACULTY', 'GUARD', 'ADMIN'];
      if (roles.length === 0 || roles.some((r: string) => !validRoles.includes(r))) {
        return res.status(400).json({ error: 'allowedRoles must be a comma-separated list of STUDENT,FACULTY,GUARD,ADMIN.' });
      }
      data.allowedRoles = roles.join(',');
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'No valid fields to update.' });
    }

    const updated = await prisma.zone.update({ where: { id }, data });

    await invalidateCache('parksense:zones');

    return res.json({ message: 'Zone updated successfully.', zone: updated });
  } catch (error: any) {
    console.error('updateZone error:', error);
    return res.status(500).json({ error: 'Internal server error while updating zone.' });
  }
};

export const updateSlotStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, isDisabled } = req.body;

    if (!status && isDisabled === undefined) {
      return res.status(400).json({ error: 'Status or isDisabled is required.' });
    }

    // Verify valid status
    const validStatuses = ['AVAILABLE', 'OCCUPIED', 'RESERVED', 'DISABLED'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid slot status value.' });
    }

    // RESERVED holds must go through the reservation API so they get a 15-minute expiry.
    // A manual override to RESERVED would create a hold that never expires.
    if (status === 'RESERVED') {
      return res.status(400).json({
        error: 'Cannot set RESERVED manually. Use the reservation flow so the hold expires automatically.',
      });
    }

    const slot = await prisma.slot.findUnique({ where: { id } });
    if (!slot) {
      return res.status(404).json({ error: 'Slot not found.' });
    }

    // Keep reservations consistent with manual overrides
    if (status && status !== 'RESERVED') {
      const activeRes = await prisma.reservation.findMany({
        where: { slotId: id, status: 'ACTIVE', expiresAt: { gt: new Date() } },
        select: { id: true },
      });

      if (activeRes.length > 0) {
        if (status === 'OCCUPIED') {
          // Vehicle physically entered: fulfill the holds
          await prisma.reservation.updateMany({
            where: { id: { in: activeRes.map((r) => r.id) } },
            data: { status: 'FULFILLED' },
          });
        } else {
          // Slot freed/disabled: release the holds
          await prisma.reservation.updateMany({
            where: { id: { in: activeRes.map((r) => r.id) } },
            data: { status: 'CANCELLED' },
          });
        }
      }
    }

    // Prepare update data
    const updateData: any = {};
    if (status) updateData.status = status;
    if (isDisabled !== undefined) updateData.isDisabled = isDisabled;

    const updatedSlot = await prisma.slot.update({
      where: { id },
      data: updateData,
    });

    // Invalidate caches
    await invalidateCache('parksense:slots');
    await invalidateCache('parksense:zones');

    // Emit live Socket.io updates
    if (status) {
      await emitSlotUpdate(id, status);
    }

    return res.json({
      message: 'Slot updated successfully',
      slot: updatedSlot,
    });
  } catch (error: any) {
    console.error('updateSlotStatus error:', error);
    return res.status(500).json({ error: 'Internal server error while updating slot status.' });
  }
};
