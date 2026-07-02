const mongoose = require('mongoose');

const exerciseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  sets: { type: Number, required: true },
  reps: { type: Number, required: true },
  isDone: { type: Boolean, default: false },
  lastCompletedAt: { type: Date, default: null },
  lastWeight: { type: Number, default: 0 },
  currentWeight: { type: Number, default: 0 }
});

const workoutSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  dayOfWeek: { type: String, required: true }, // e.g., 'Monday'
  targetMuscles: { type: String, required: true }, // e.g., 'Chest & Triceps'
  exercises: [exerciseSchema]
}, { timestamps: true });

module.exports = mongoose.model('Workout', workoutSchema);
