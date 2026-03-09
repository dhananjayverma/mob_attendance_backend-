const express = require('express');
const mongoose = require('mongoose');
const { authMiddleware } = require('../middleware/auth');
const Notification = require('../models/Notification');

const router = express.Router();

router.get('/', authMiddleware, async (req, res) => {
  try {
    let notifications = await Notification.find({ userId: req.user.mongoId })
      .sort({ createdAt: -1 })
      .lean();

    if (notifications.length === 0) {
      await Notification.create({
        userId: req.user.mongoId,
        title: 'Welcome to Attendance App',
        body: 'Your notifications will appear here.',
        read: false,
      });
      notifications = await Notification.find({ userId: req.user.mongoId })
        .sort({ createdAt: -1 })
        .lean();
    }

    res.json({
      success: true,
      notifications: notifications.map((n) => ({
        id: n._id.toString(),
        title: n.title,
        body: n.body,
        read: n.read,
        createdAt: n.createdAt,
      })),
    });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.patch('/:id/read', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid notification id' });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: id, userId: req.user.mongoId },
      { $set: { read: true } },
      { returnDocument: 'after' }
    ).lean();

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    res.json({
      success: true,
      notification: {
        id: notification._id.toString(),
        title: notification.title,
        body: notification.body,
        read: notification.read,
        createdAt: notification.createdAt,
      },
    });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
