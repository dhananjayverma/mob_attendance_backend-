const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    collegeId: { type: String, required: true, unique: true },
    name:      { type: String, required: true },
    email:     { type: String, required: true, unique: true, lowercase: true },
    phone:     { type: String, default: '' },
    password:  { type: String, required: true },
  },
  { timestamps: true }
);

// Hash password before save (Mongoose 8 — no next param needed)
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Compare password
userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model('User', userSchema);
