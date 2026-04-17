const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');
const { calculateDistance } = require('./utils/haversine');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // Allow all origins for dev
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json());

// In-memory store for users
// Structure: Map<username, { lat, lng, socketId, lastSeen }>
const users = new Map();

// --- REST API ENDPOINTS --- //

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', usersCount: users.size });
});

app.post('/api/location', (req, res) => {
  const { username, lat, lng } = req.body;
  if (!username || lat == null || lng == null) {
    return res.status(400).json({ error: 'Missing parameters' });
  }

  const existing = users.get(username) || {};
  users.set(username, { ...existing, lat, lng, lastSeen: Date.now() });
  
  res.json({ success: true });
});

app.get('/api/distance', (req, res) => {
  const { user1, user2 } = req.query;
  if (!user1 || !user2) return res.status(400).json({ error: 'Missing users' });

  const p1 = users.get(user1);
  const p2 = users.get(user2);

  if (!p1 || !p2) {
    return res.status(404).json({ error: 'One or both users not found' });
  }

  const distance = calculateDistance(p1.lat, p1.lng, p2.lat, p2.lng);
  res.json({ distance, p1: { lat: p1.lat, lng: p1.lng }, p2: { lat: p2.lat, lng: p2.lng } });
});

// --- WEBSOCKET ENGINE --- //

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  // When a user identifies themselves
  socket.on('join', ({ username }) => {
    socket.join('global'); // Join global room (can be split into custom rooms)
    socket.username = username; // bind username to socket
    const existing = users.get(username) || {};
    users.set(username, { ...existing, socketId: socket.id, lastSeen: Date.now() });
    console.log(`User mapped: ${username} -> ${socket.id}`);
  });

  // When a user streams their location iteratively
  socket.on('updateLocation', ({ username, lat, lng }) => {
    const existing = users.get(username) || {};
    users.set(username, { ...existing, lat, lng, socketId: socket.id, lastSeen: Date.now() });

    // Broadcast the update to others so they can immediately recalculate the distance
    io.to('global').emit('locationUpdate', { username, lat, lng });
  });

  // Provide an event to calculate real-time distance
  socket.on('requestDistance', ({ targetUsername }) => {
    if (!socket.username) return;
    
    const self = users.get(socket.username);
    const target = users.get(targetUsername);

    if (self && target) {
      const distance = calculateDistance(self.lat, self.lng, target.lat, target.lng);
      socket.emit('distanceUpdate', {
        distance,
        targetUsername,
        targetLocation: { lat: target.lat, lng: target.lng }
      });
    } else {
      socket.emit('targetNotFound', { targetUsername });
    }
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
    // Optional: We can keep the last known location, or remove them
    // users.delete(socket.username);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Backend tracking server running on port ${PORT}`);
});
