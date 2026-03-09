const mongoose = require('mongoose');

const attendanceRecordSchema = new mongoose.Schema(
  {
    userId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date:     { type: String, required: true },
    hours:    { type: String, required: true },
    clockIn:  { type: String, required: true },
    clockOut: { type: String, required: true },
    faceCaptured:   { type: Boolean, default: false },
    facePhotoUri:   { type: String, default: '' },
    faceCapturedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AttendanceRecord', attendanceRecordSchema);
