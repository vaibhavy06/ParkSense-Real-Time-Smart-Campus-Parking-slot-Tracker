import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

const prisma = new PrismaClient();

// Demo device key — must match IOT_MASTER_KEY in .env for the simulator
const DEMO_IOT_KEY = process.env.IOT_MASTER_KEY || 'parksense-demo-iot-key';
const hashKey = (key: string) => crypto.createHash('sha256').update(key).digest('hex');

async function main() {
  console.log('Seeding ParkSense database (SQLite)...');

  // 1. Clean existing database
  await prisma.entryLog.deleteMany({});
  await prisma.reservation.deleteMany({});
  await prisma.slot.deleteMany({});
  await prisma.zone.deleteMany({});
  await prisma.user.deleteMany({});

  // 2. Create Users
  const passwordHashAdmin = await bcrypt.hash('admin123', 10);
  const passwordHashFaculty = await bcrypt.hash('faculty123', 10);
  const passwordHashStudent1 = await bcrypt.hash('student123', 10);
  const passwordHashStudent2 = await bcrypt.hash('student123', 10);
  const passwordHashGuard = await bcrypt.hash('guard123', 10);

  const admin = await prisma.user.create({
    data: {
      name: 'Dr. Akhilesh Kumar (Director)',
      email: 'admin@parksense.in',
      password: passwordHashAdmin,
      role: 'ADMIN',
    },
  });

  const faculty = await prisma.user.create({
    data: {
      name: 'Prof. Rajesh Yadav (HOD CSE)',
      email: 'faculty@parksense.in',
      password: passwordHashFaculty,
      role: 'FACULTY',
      vehicleNo: 'UP32CS9999',
    },
  });

  const student1 = await prisma.user.create({
    data: {
      name: 'Vaibhav Yadav',
      email: 'student1@parksense.in',
      password: passwordHashStudent1,
      role: 'STUDENT',
      vehicleNo: 'UP32AB1234',
    },
  });

  const student2 = await prisma.user.create({
    data: {
      name: 'Anjali Sharma',
      email: 'student2@parksense.in',
      password: passwordHashStudent2,
      role: 'STUDENT',
      vehicleNo: 'UP16CD5678',
    },
  });

  const guard = await prisma.user.create({
    data: {
      name: 'Subedar Singh (Head Guard)',
      email: 'guard@parksense.in',
      password: passwordHashGuard,
      role: 'GUARD',
    },
  });

  console.log('Users seeded.');

  // 3. Create Zones
  const zoneA = await prisma.zone.create({
    data: {
      name: 'Zone A - Main Gate',
      totalSlots: 30,
      allowedRoles: 'STUDENT,FACULTY,GUARD,ADMIN',
    },
  });

  const zoneB = await prisma.zone.create({
    data: {
      name: 'Zone B - Academic Block',
      totalSlots: 25,
      allowedRoles: 'STUDENT,FACULTY,GUARD,ADMIN',
    },
  });

  const zoneC = await prisma.zone.create({
    data: {
      name: 'Zone C - Hostel & Canteen',
      totalSlots: 20,
      allowedRoles: 'STUDENT,FACULTY,GUARD,ADMIN',
    },
  });

  const zoneFaculty = await prisma.zone.create({
    data: {
      name: 'Zone D - Faculty Block',
      totalSlots: 15,
      allowedRoles: 'FACULTY,ADMIN',
    },
  });

  console.log('Zones seeded.');

  // Helper to generate slots
  const slotsData: {
    slotCode: string;
    zoneId: string;
    status: string;
    x: number;
    y: number;
  }[] = [];

  // Zone A - Main Gate (30 slots: A-01 to A-30)
  for (let i = 0; i < 30; i++) {
    const isRow2 = i >= 15;
    const colIndex = i % 15;
    slotsData.push({
      slotCode: `A-${String(i + 1).padStart(2, '0')}`,
      zoneId: zoneA.id,
      status: 'AVAILABLE',
      x: 75 + colIndex * 33,
      y: isRow2 ? 140 : 80,
    });
  }

  // Zone B - Academic Block (25 slots: B-01 to B-25)
  for (let i = 0; i < 25; i++) {
    const isRow2 = i >= 13;
    const colIndex = isRow2 ? i - 13 : i;
    slotsData.push({
      slotCode: `B-${String(i + 1).padStart(2, '0')}`,
      zoneId: zoneB.id,
      status: 'AVAILABLE',
      x: 75 + colIndex * 33,
      y: isRow2 ? 260 : 200,
    });
  }

  // Zone C - Hostel/Canteen (20 slots: C-01 to C-20)
  for (let i = 0; i < 20; i++) {
    const isRow2 = i >= 10;
    const colIndex = i % 10;
    slotsData.push({
      slotCode: `C-${String(i + 1).padStart(2, '0')}`,
      zoneId: zoneC.id,
      status: 'AVAILABLE',
      x: 75 + colIndex * 33,
      y: isRow2 ? 380 : 320,
    });
  }

  // Faculty Zone - Admin Block (15 slots: F-01 to F-15)
  for (let i = 0; i < 15; i++) {
    const isRow2 = i >= 8;
    const colIndex = isRow2 ? i - 8 : i;
    slotsData.push({
      slotCode: `F-${String(i + 1).padStart(2, '0')}`,
      zoneId: zoneFaculty.id,
      status: 'AVAILABLE',
      x: 75 + colIndex * 33,
      y: isRow2 ? 500 : 440,
    });
  }

  let occupiedCount = 0;
  let reservedCount = 0;
  const slots: any[] = [];

  for (let idx = 0; idx < slotsData.length; idx++) {
    const item = slotsData[idx];
    if (item.slotCode === 'A-01') {
      item.status = 'AVAILABLE';
    } else {
      const rand = Math.random();
      if (rand < 0.6 && occupiedCount < 54) {
        item.status = 'OCCUPIED';
        occupiedCount++;
      } else if (rand < 0.7 && reservedCount < 9) {
        item.status = 'RESERVED';
        reservedCount++;
      } else {
        item.status = 'AVAILABLE';
      }
    }

    const createdSlot = await prisma.slot.create({
      data: item,
    });
    slots.push(createdSlot);
  }

  console.log(`Slots seeded: ${slots.length} total. Occupied: ${occupiedCount}, Reserved: ${reservedCount}, Available: ${slots.length - occupiedCount - reservedCount}`);

  // 4. Create Active Reservations
  const reservedSlots = slots.filter((s) => s.status === 'RESERVED');
  const activeReservationUsers = [student1, student2, faculty];

  for (let i = 0; i < reservedSlots.length; i++) {
    const slot = reservedSlots[i];
    let user = activeReservationUsers[i % activeReservationUsers.length];
    
    if (slot.slotCode.startsWith('F')) {
      user = faculty;
    }

    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 15);

    await prisma.reservation.create({
      data: {
        userId: user.id,
        slotId: slot.id,
        expiresAt,
        status: 'ACTIVE',
      },
    });
  }

  console.log('Active reservations created.');

  // 4b. Register IoT sensor devices (demo key = IOT_MASTER_KEY)
  const deviceSpecs = [
    { deviceId: 'ESP32-A01', name: 'Gate A Ultrasonic Node', slotCode: 'A-05' },
    { deviceId: 'ESP32-B07', name: 'Academic Block Node', slotCode: 'B-07' },
    { deviceId: 'ESP32-C03', name: 'Hostel Block Node', slotCode: 'C-03' },
    { deviceId: 'ESP32-F02', name: 'Faculty Block Node', slotCode: 'F-02' },
  ];

  for (const spec of deviceSpecs) {
    const slot = slots.find((s) => s.slotCode === spec.slotCode);
    await prisma.sensorDevice.upsert({
      where: { deviceId: spec.deviceId },
      update: { name: spec.name, slotId: slot?.id || null, apiKeyHash: hashKey(DEMO_IOT_KEY) },
      create: {
        deviceId: spec.deviceId,
        name: spec.name,
        slotId: slot?.id || null,
        apiKeyHash: hashKey(DEMO_IOT_KEY),
        firmware: 'parksense-fw-1.0.0',
        lastHeartbeat: new Date(),
        isOnline: true,
      },
    });
  }
  console.log('Sensor devices registered.');

  // 5. Create realistic 30-day entry/exit history for analytics
  const vehicleList = ['UP32AB1234', 'UP16CD5678', 'UP32CS9999', 'DL3CFF8888', 'HR26XY5555', 'UP80AL0001', 'MH02BE9911'];
  const seededUsers = [student1, student2, faculty];

  console.log('Generating 30 days of realistic entry/exit logs...');

  const logRows: {
    slotId: string;
    userId: string | null;
    vehicleNo: string;
    action: string;
    timestamp: Date;
  }[] = [];

  const occupiedSlotIds = slots.filter((s) => s.status === 'OCCUPIED').map((s) => s.id);
  const availableSlotIds = slots.filter((s) => s.status === 'AVAILABLE').map((s) => s.id);

  for (let day = 29; day >= 0; day--) {
    const date = new Date();
    date.setDate(date.getDate() - day);
    const dayOfWeek = date.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    // Campus traffic profile: heavy 8-10am and 2-5pm, moderate midday, light nights
    const hourlyWeight = (hour: number) => {
      if (isWeekend) {
        if (hour >= 10 && hour <= 16) return 0.5;
        if (hour >= 18 && hour <= 21) return 0.3;
        return 0.05;
      }
      if (hour >= 8 && hour <= 10) return 1.0;   // morning arrival rush
      if (hour >= 11 && hour <= 13) return 0.45; // midday
      if (hour >= 14 && hour <= 17) return 0.85; // afternoon classes
      if (hour >= 18 && hour <= 20) return 0.4;  // evening departures
      return 0.05;
    };

    const dayEvents = isWeekend ? 14 : 34; // events per day

    for (let e = 0; e < dayEvents; e++) {
      // pick an hour weighted by traffic profile
      const weights = Array.from({ length: 24 }, (_, h) => hourlyWeight(h));
      const totalWeight = weights.reduce((a, b) => a + b, 0);
      let r = Math.random() * totalWeight;
      let hour = 0;
      for (let h = 0; h < 24; h++) {
        r -= weights[h];
        if (r <= 0) { hour = h; break; }
      }

      const slotPool = Math.random() < 0.55 && occupiedSlotIds.length ? occupiedSlotIds : availableSlotIds;
      const slotId = slotPool[Math.floor(Math.random() * slotPool.length)];
      const action = Math.random() < 0.52 ? 'ENTRY' : 'EXIT';
      const ts = new Date(date);
      ts.setHours(hour, Math.floor(Math.random() * 60), Math.floor(Math.random() * 60), 0);

      logRows.push({
        slotId,
        userId: Math.random() < 0.6 ? seededUsers[Math.floor(Math.random() * seededUsers.length)].id : null,
        vehicleNo: vehicleList[Math.floor(Math.random() * vehicleList.length)],
        action,
        timestamp: ts,
      });
    }
  }

  // createMany in chunks for speed
  const CHUNK = 500;
  for (let i = 0; i < logRows.length; i += CHUNK) {
    await prisma.entryLog.createMany({ data: logRows.slice(i, i + CHUNK) });
  }

  console.log(`Logs seeded successfully: ${logRows.length} records over 30 days.`);
  console.log('Database Seeding Completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
