// ParkSense IoT sensor simulator
// Sends realistic occupancy telemetry to POST /api/iot/slot-update
// Usage: node scripts/iot-simulator.mjs [intervalSeconds]
// Requires the API server running and IOT_MASTER_KEY set (see .env.example).

const API = process.env.API_URL || 'http://localhost:5000/api';
const API_KEY = process.env.IOT_MASTER_KEY || 'parksense-demo-iot-key';
const INTERVAL = (parseInt(process.argv[2], 10) || 8) * 1000;

const DEVICES = ['ESP32-A01', 'ESP32-B07', 'ESP32-C03', 'ESP32-F02'];
const SLOTS = ['A-01', 'A-05', 'A-12', 'B-03', 'B-07', 'B-15', 'C-02', 'C-09', 'F-01', 'F-06'];

const state = new Map(); // slotCode -> occupied

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

async function sendUpdate(deviceId, slotCode) {
  const occupied = Math.random() < 0.5;
  // Avoid spamming identical state — flip roughly half the time
  if (state.get(slotCode) === occupied && Math.random() < 0.7) return;
  state.set(slotCode, occupied);

  try {
    const res = await fetch(`${API}/iot/slot-update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deviceId,
        slotId: slotCode,
        occupied,
        timestamp: new Date().toISOString(),
        apiKey: API_KEY,
      }),
    });
    const data = await res.json();
    console.log(`[IoT] ${deviceId} -> ${slotCode}: occupied=${occupied} (${res.status}) ${data.message || data.error || ''}`);
  } catch (err) {
    console.error(`[IoT] request failed: ${err.message}`);
  }
}

console.log(`[IoT Simulator] Pushing telemetry to ${API} every ${INTERVAL / 1000}s`);
setInterval(() => {
  sendUpdate(pick(DEVICES), pick(SLOTS));
}, INTERVAL);

// Immediate first reading
sendUpdate(pick(DEVICES), pick(SLOTS));
