const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email:    { type: String, required: true, unique: true },
  password: { type: String, required: true },
  xp: { type: Number, default: 0 },
  level: { type: Number, default: 1 },
  currentStreak: { type: Number, default: 0 },
  lastActiveDate: { type: Date, default: null },
  weightHistory: [{ date: Date, weight: Number }],
  
  // Nutrition tracking
  caloriesGoal: { type: Number, default: 2000 },
  currentCalories: { type: Number, default: 0 },
  protein: { type: Number, default: 0 },
  carbs: { type: Number, default: 0 },
  fats: { type: Number, default: 0 },
  lastNutritionReset: { type: Date, default: Date.now },
  
  // Phase 3 & 4 additions
  workoutHistory: [{ type: String }], // Array of 'YYYY-MM-DD' dates
  theme: { type: String, default: 'dark', enum: ['dark', 'light', 'neon'] },
  
  proteinGoal: { type: Number, default: 150 },
  carbsGoal: { type: Number, default: 200 },
  fatsGoal: { type: Number, default: 70 },
  
  sleepHistory: [{
    date: { type: Date, default: Date.now },
    hours: Number,
    recoveryScore: Number
  }],

  measurementsHistory: [{
    date: { type: Date, default: Date.now },
    chest: Number,
    waist: Number,
    arms: Number,
    thighs: Number
  }],

  // Phase 6: Hydration
  waterIntake: { type: Number, default: 0 },       // ml today
  waterGoal: { type: Number, default: 3000 },       // ml daily target
  lastWaterReset: { type: Date, default: Date.now },

  // Phase 6: Cardio
  cardioHistory: [{
    date: { type: Date, default: Date.now },
    steps: { type: Number, default: 0 },
    distanceKm: { type: Number, default: 0 },
    durationMin: { type: Number, default: 0 },
    type: { type: String, default: 'walk' }         // walk, run, cycle
  }],

  // Phase 6: Volume Analytics
  volumeHistory: [{
    weekLabel: String,
    totalVolume: Number
  }],

  // Phase 7: Session Timer + BMI
  sessionHistory: [{
    date: { type: Date, default: Date.now },
    durationSeconds: Number
  }],
  height: { type: Number, default: 0 }   // in cm, for BMI calc
}, { timestamps: true });

userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
