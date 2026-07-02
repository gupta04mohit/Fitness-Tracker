const mongoose = require('mongoose');

const socialSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  actionText: { type: String, required: true }, // E.g., "{username} just completed Chest Day!"
  icon: { type: String, default: '🔥' }
}, { timestamps: true });

module.exports = mongoose.model('Social', socialSchema);
