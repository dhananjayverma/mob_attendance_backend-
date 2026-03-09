const mongoose = require('mongoose');

const attendanceSummarySchema = new mongoose.Schema(
  {
    userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    total:     { type: Number, default: 0 },
    attended:  { type: Number, default: 0 },
    percentage:{ type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AttendanceSummary', attendanceSummarySchema);
