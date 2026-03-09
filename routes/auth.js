const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AttendanceSummary = require('../models/AttendanceSummary');
const Notification = require('../models/Notification');
const Conversation = require('../models/Conversation');
const ChatMessage = require('../models/ChatMessage');

const router = express.Router();

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  try {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user.collegeId, mongoId: user._id.toString(), name: user.name, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      success: true,
      token,
      user: { id: user.collegeId, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// POST /api/auth/login-college
router.post('/login-college', async (req, res) => {
  const rawCollegeId = req.body?.collegeId;
  const collegeId = String(rawCollegeId || '').trim().toUpperCase();

  if (!rawCollegeId || !collegeId) {
    return res.status(400).json({ success: false, message: 'College ID is required' });
  }

  try {
    const user = await User.findOne({
      $expr: {
        $eq: [{ $toUpper: { $trim: { input: '$collegeId' } } }, collegeId],
      },
    });
    if (!user) {
      return res.status(401).json({ success: false, message: 'College ID not found' });
    }

    const token = jwt.sign(
      { id: user.collegeId, mongoId: user._id.toString(), name: user.name, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      success: true,
      token,
      user: { id: user.collegeId, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// POST /api/auth/login-phone
router.post('/login-phone', async (req, res) => {
  const { phone } = req.body;

  if (!phone) {
    return res.status(400).json({ success: false, message: 'Phone number is required' });
  }

  try {
    const user = await User.findOne({ phone });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Phone number not found' });
    }

    const token = jwt.sign(
      { id: user.collegeId, mongoId: user._id.toString(), name: user.name, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      success: true,
      token,
      user: { id: user.collegeId, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { name, email, phone, password } = req.body;
  const collegeId = String(req.body?.collegeId || '').trim().toUpperCase();

  if (!name || !collegeId || !email || !password) {
    return res.status(400).json({ success: false, message: 'All fields are required' });
  }

  if (password.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
  }

  try {
    const existing = await User.findOne({ $or: [{ email: email.toLowerCase() }, { collegeId }] });
    if (existing) {
      const field = existing.email === email.toLowerCase() ? 'Email' : 'College ID';
      return res.status(409).json({ success: false, message: `${field} already registered` });
    }

    const user = new User({ name, collegeId, email, phone: phone || '', password });
    await user.save();

    await AttendanceSummary.create({ userId: user._id, total: 0, attended: 0, percentage: 0 });

    await Notification.create({
      userId: user._id,
      title: 'Welcome to Attendance App',
      body: 'Your account is ready. You will receive attendance and class updates here.',
      read: false,
    });

    const conversation = await Conversation.create({
      userId: user._id,
      name: 'Support',
      avatar: 'S',
    });

    await ChatMessage.create({
      conversationId: conversation._id,
      userId: user._id,
      text: 'Hi! This is support. Reach out here if you need help.',
      fromMe: false,
      read: false,
    });

    const token = jwt.sign(
      { id: user.collegeId, mongoId: user._id.toString(), name: user.name, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      success: true,
      token,
      user: { id: user.collegeId, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  res.json({ success: true, message: 'Logged out' });
});

module.exports = router;
