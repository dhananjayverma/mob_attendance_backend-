require('dotenv').config({ quiet: true, override: true });

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes       = require('./routes/auth');
const attendanceRoutes = require('./routes/attendance');
const notificationsRoutes = require('./routes/notifications');
const messagesRoutes = require('./routes/messages');

const app  = express();
const PORT = process.env.PORT;

if (!PORT) {
  throw new Error('PORT is required in backend/.env');
}

connectDB().then(() => {
  app.use(cors({ optionsSuccessStatus: 200 }));
  app.use(express.json({ limit: '10mb' }));

  app.use('/api/auth',       authRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/messages', messagesRoutes);

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      message: 'Attendance API v2 is running',
      routes: ['/api/auth', '/api/attendance', '/api/notifications', '/api/messages'],
    });
  });

  app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
  });

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log('Routes active: /api/auth, /api/attendance, /api/notifications, /api/messages');
  });
});
