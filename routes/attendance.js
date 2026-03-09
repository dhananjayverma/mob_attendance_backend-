const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const Subject           = require('../models/Subject');
const AttendanceRecord  = require('../models/AttendanceRecord');
const AttendanceSummary = require('../models/AttendanceSummary');

const router = express.Router();
const DEFAULT_SUBJECTS = [
  { name: 'Programming', time: '09:30 AM - 12:00 PM', status: 'completed', progress: 1 },
  { name: 'Mini Project', time: '01:30 PM - 03:00 PM', status: 'completed', progress: 1 },
  { name: 'Representation Techniques', time: '03:30 PM - 05:00 PM', status: 'in-progress', progress: 0.86 },
];

function formatDate(d) {
  const months = ['January','February','March','April','May','June',
    'July','August','September','October','November','December'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function formatTime(d) {
  const h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${m} ${ampm}`;
}

router.get('/subjects', authMiddleware, async (req, res) => {
  try {
    let subjects = await Subject.find().lean();
    if (subjects.length === 0) {
      await Subject.insertMany(DEFAULT_SUBJECTS);
      subjects = await Subject.find().lean();
    }
    res.json({ success: true, subjects });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.get('/summary', authMiddleware, async (req, res) => {
  try {
    const summary = await AttendanceSummary.findOne({ userId: req.user.mongoId }).lean();
    res.json({
      success: true,
      summary: summary
        ? { total: summary.total, attended: summary.attended, percentage: summary.percentage }
        : { total: 0, attended: 0, percentage: 0 },
    });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.get('/records', authMiddleware, async (req, res) => {
  try {
    const records = await AttendanceRecord.find({ userId: req.user.mongoId })
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      records: records.map((r) => ({
        id: r._id.toString(),
        date: r.date,
        hours: r.hours,
        clockIn: r.clockIn,
        clockOut: r.clockOut,
        faceCaptured: !!r.faceCaptured,
        facePhotoUri: r.facePhotoUri || '',
        faceCapturedAt: r.faceCapturedAt || null,
      })),
    });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.get('/today-hours', authMiddleware, async (req, res) => {
  try {
    const todayStr = formatDate(new Date());
    const count = await AttendanceRecord.countDocuments({ userId: req.user.mongoId, date: todayStr });
    res.json({ success: true, completed: Math.min(count * 2, 8), total: 8 });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

router.post('/mark', authMiddleware, async (req, res) => {
  try {
    const { faceCaptured, facePhotoUri } = req.body || {};
    const now = new Date();
    const clockIn  = formatTime(now);
    const clockOut = formatTime(new Date(now.getTime() + 2 * 60 * 60 * 1000));

    const record = await AttendanceRecord.create({
      userId:  req.user.mongoId,
      date:    formatDate(now),
      hours:   '02:00:00 hrs',
      clockIn,
      clockOut,
      faceCaptured: !!faceCaptured,
      facePhotoUri: facePhotoUri ? String(facePhotoUri) : '',
      faceCapturedAt: faceCaptured ? now : null,
    });

    const summary = await AttendanceSummary.findOneAndUpdate(
      { userId: req.user.mongoId },
      { $inc: { attended: 1, total: 1 } },
      { returnDocument: 'after', upsert: true }
    );
    summary.percentage = Math.round((summary.attended / summary.total) * 100);
    await summary.save();

    res.json({
      success: true,
      record: {
        id: record._id.toString(),
        date: record.date,
        hours: record.hours,
        clockIn: record.clockIn,
        clockOut: record.clockOut,
        faceCaptured: !!record.faceCaptured,
        facePhotoUri: record.facePhotoUri || '',
        faceCapturedAt: record.faceCapturedAt || null,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
