const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json()); // for parsing JSON body

const dbFilePath = path.join(__dirname, 'db.json');

function readDB() {
  try {
    const data = fs.readFileSync(dbFilePath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading DB:', err);
    return { devices: {} };
  }
}

function writeDB(data) {
  try {
    fs.writeFileSync(dbFilePath, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Error writing DB:', err);
  }
}

// Ping endpoint
app.get('/ping', (req, res) => {
  res.status(200).send('pong');
});

app.get('/status', (req, res) => {
  const device_id = req.query.device_id;
  if (!device_id) {
    return res.status(400).json({ error: 'No device_id provided' });
  }

  const db = readDB();
  const device = db.devices[device_id];

  if (!device) {
    return res.status(404).json({ error: 'Device not found' });
  }

  res.json(device);
});

// Support GET /control for compatibility with Flutter app
app.get('/control', (req, res) => {
  const device_id = req.query.device_id;
  const motor_command = req.query.motor_command;

  if (!device_id || !motor_command) {
    return res.status(400).json({ error: 'device_id and motor_command required' });
  }

  const db = readDB();
  if (!db.devices[device_id]) {
    db.devices[device_id] = {};
  }

  db.devices[device_id].motor_command = motor_command;
  db.devices[device_id].last_update = new Date().toISOString();
  db.devices[device_id].motor_status = motor_command;

  writeDB(db);

  res.json({ status: 'OK', device: db.devices[device_id] });
});

// Also keep POST /control if you want future clients to use POST with JSON body
app.post('/control', (req, res) => {
  const { device_id, motor_command } = req.body;
  if (!device_id || !motor_command) {
    return res.status(400).json({ error: 'device_id and motor_command required' });
  }

  const db = readDB();
  if (!db.devices[device_id]) {
    db.devices[device_id] = {};
  }

  db.devices[device_id].motor_command = motor_command;
  db.devices[device_id].last_update = new Date().toISOString();
  db.devices[device_id].motor_status = motor_command;

  writeDB(db);

  res.json({ status: 'OK', device: db.devices[device_id] });
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
