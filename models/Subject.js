const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema(
  {
    name:     { type: String, required: true },
    time:     { type: String, required: true },
    status:   { type: String, enum: ['completed', 'in-progress'], default: 'in-progress' },
    progress: { type: Number, default: 0, min: 0, max: 1 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Subject', subjectSchema);
