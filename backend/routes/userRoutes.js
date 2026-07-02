const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const User = require('../models/User');
const Social = require('../models/Social');
const router = express.Router();

// Get User Stats (XP, Level, Streak, Weight History) + Analytics insights
router.get('/stats', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    
    // Daily Nutrition & Hydration Reset Logic
    const now = new Date();
    if (user.lastNutritionReset && (now - user.lastNutritionReset) / 36e5 > 24) {
      user.currentCalories = 0; user.protein = 0; user.carbs = 0; user.fats = 0;
      user.lastNutritionReset = now;
      await user.save();
    }
    if (user.lastWaterReset && (now - user.lastWaterReset) / 36e5 > 24) {
      user.waterIntake = 0;
      user.lastWaterReset = now;
      await user.save();
    }

    // Smart Analytics Logic
    let insight = "Keep pushing! Log your weight to get tailored insights.";
    if (user.currentStreak >= 4) {
      insight = `You're on a ${user.currentStreak}-day streak! You might need a rest day soon. 🔥`;
    } else if (user.weightHistory && user.weightHistory.length >= 2) {
      const len = user.weightHistory.length;
      const w1 = user.weightHistory[len-2].weight;
      const w2 = user.weightHistory[len-1].weight;
      if (w2 < w1) insight = `Great job! Your weight is trending downwards by ${w1 - w2} lbs. 📉`;
      else if (w2 > w1) insight = `Bulking season? You're up ${w2 - w1} lbs! 💪`;
      else insight = 'Weight is stable, maintaining muscle! ⚖️';
    }

    // Rank Calculation
    let rankTitle = "Novice Lifter";
    if (user.level >= 25) rankTitle = "Olympian";
    else if (user.level >= 15) rankTitle = "Gym God";
    else if (user.level >= 10) rankTitle = "Iron Junkie";
    else if (user.level >= 5) rankTitle = "Dedicated Athlete";

    // Achievements Evaluation
    const achievements = [];
    if (user.level >= 5) achievements.push({ id: 'lvl5', icon: '🔰', name: 'Beginner\'s Luck', desc: 'Reached Level 5' });
    if (user.level >= 20) achievements.push({ id: 'lvl20', icon: '⚡', name: 'Ascended', desc: 'Reached Level 20' });
    if (user.currentStreak >= 3) achievements.push({ id: 'str3', icon: '🔥', name: 'On Fire', desc: '3-Day Streak' });
    if (user.currentStreak >= 7) achievements.push({ id: 'str7', icon: '🌋', name: 'Unstoppable', desc: '7-Day Streak' });
    if (user.workoutHistory?.length >= 10) achievements.push({ id: 'hist10', icon: '📆', name: 'Consistent', desc: '10 Workouts Logged' });
    if (user.weightHistory?.length >= 5) achievements.push({ id: 'wht5', icon: '⚖️', name: 'Tracker', desc: '5 Weight Logs' });

    let result = user.toObject();
    result.insight = insight;
    result.rankTitle = rankTitle;
    result.achievements = achievements;

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Log new body weight
router.post('/weight', protect, async (req, res) => {
  try {
    const { weight } = req.body;
    if (!weight) return res.status(400).json({ message: 'Weight is required' });

    const user = await User.findById(req.user._id);
    user.weightHistory.push({ date: new Date(), weight: Number(weight) });
    await user.save();
    
    res.json(user.weightHistory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Log Nutrition
router.post('/nutrition', protect, async (req, res) => {
  try {
    const { calories, protein, carbs, fats } = req.body;
    const user = await User.findById(req.user._id);
    
    user.currentCalories += Number(calories) || 0;
    user.protein += Number(protein) || 0;
    user.carbs += Number(carbs) || 0;
    user.fats += Number(fats) || 0;
    
    await user.save();
    res.json({ currentCalories: user.currentCalories, protein: user.protein, carbs: user.carbs, fats: user.fats });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get Leaderboard (Top 5 users by Level/XP)
router.get('/leaderboard', protect, async (req, res) => {
  try {
    const topUsers = await User.find({})
      .select('username level xp currentStreak')
      .sort({ level: -1, xp: -1 })
      .limit(5);
    res.json(topUsers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Change App Theme
router.post('/theme', protect, async (req, res) => {
  try {
    const { theme } = req.body;
    const user = await User.findById(req.user._id);
    if (['dark', 'light', 'neon'].includes(theme)) {
      user.theme = theme;
      await user.save();
    }
    res.json({ theme: user.theme });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update Custom Macro Targets
router.post('/targets', protect, async (req, res) => {
  try {
    const { caloriesGoal, proteinGoal, carbsGoal, fatsGoal } = req.body;
    const user = await User.findById(req.user._id);
    if(caloriesGoal) user.caloriesGoal = caloriesGoal;
    if(proteinGoal) user.proteinGoal = proteinGoal;
    if(carbsGoal) user.carbsGoal = carbsGoal;
    if(fatsGoal) user.fatsGoal = fatsGoal;
    await user.save();
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add Body Measurements
router.post('/measurements', protect, async (req, res) => {
  try {
    const { chest, waist, arms, thighs } = req.body;
    const user = await User.findById(req.user._id);
    user.measurementsHistory.push({ chest, waist, arms, thighs, date: new Date() });
    await user.save();
    res.json(user.measurementsHistory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Export all user data
router.get('/export', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    const workouts = await require('../models/Workout').find({ user: req.user._id });
    
    const exportData = {
      profile: user,
      workouts: workouts,
      exportedAt: new Date()
    };
    
    res.json(exportData);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Log Recovery
router.post('/recovery', protect, async (req, res) => {
  try {
    const { hours, recoveryScore } = req.body;
    const user = await User.findById(req.user._id);
    user.sleepHistory.push({ hours, recoveryScore, date: new Date() });
    await user.save();
    
    // Social feed interaction for great recovery
    if (recoveryScore >= 9) {
      await Social.create({ user: req.user._id, actionText: 'is fully recovered and ready to crush it!', icon: '🔋' });
    }

    res.json(user.sleepHistory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Fetch Global Social Feed
router.get('/social', protect, async (req, res) => {
  try {
    const feed = await Social.find()
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('user', 'username level rankTitle');
    res.json(feed);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Log Water Intake
router.post('/water', protect, async (req, res) => {
  try {
    const { amount } = req.body;  // in ml
    const user = await User.findById(req.user._id);
    user.waterIntake += Number(amount) || 0;
    await user.save();
    res.json({ waterIntake: user.waterIntake, waterGoal: user.waterGoal });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Set Water Goal
router.post('/water-goal', protect, async (req, res) => {
  try {
    const { goal } = req.body;
    const user = await User.findById(req.user._id);
    user.waterGoal = Number(goal);
    await user.save();
    res.json({ waterGoal: user.waterGoal });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Log Cardio Session
router.post('/cardio', protect, async (req, res) => {
  try {
    const { steps, distanceKm, durationMin, type } = req.body;
    const user = await User.findById(req.user._id);
    user.cardioHistory.push({
      steps: Number(steps) || 0,
      distanceKm: Number(distanceKm) || 0,
      durationMin: Number(durationMin) || 0,
      type: type || 'walk',
      date: new Date()
    });

    // XP reward for 10k steps
    if (Number(steps) >= 10000) {
      user.xp += 50;
      if (user.xp >= user.level * 100) user.level += 1;
      await Social.create({ user: req.user._id, actionText: 'crushed 10,000 steps today! 🏃‍♂️', icon: '👟' });
    }

    await user.save();
    res.json(user.cardioHistory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get Volume Analytics (aggregates from logged weights)
router.get('/volume', protect, async (req, res) => {
  try {
    const Workout = require('../models/Workout');
    const workouts = await Workout.find({ user: req.user._id });

    // Calculate total volume: sum of (sets × reps × currentWeight) for exercises with weight
    let totalVolume = 0;
    workouts.forEach(w => {
      w.exercises.forEach(ex => {
        if (ex.currentWeight && ex.isDone) {
          totalVolume += (ex.sets || 1) * (ex.reps || 1) * ex.currentWeight;
        }
      });
    });

    // Return current week volume + history
    const user = await User.findById(req.user._id);
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    const weekLabel = `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;

    res.json({
      currentWeekVolume: totalVolume,
      currentWeekLabel: weekLabel,
      volumeHistory: user.volumeHistory || []
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Log completed workout session duration
router.post('/session', protect, async (req, res) => {
  try {
    const { durationSeconds } = req.body;
    const user = await User.findById(req.user._id);
    user.sessionHistory.push({ durationSeconds, date: new Date() });
    await user.save();
    res.json(user.sessionHistory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update height (for BMI)
router.post('/height', protect, async (req, res) => {
  try {
    const { height } = req.body;  // cm
    const user = await User.findById(req.user._id);
    user.height = Number(height);
    await user.save();
    res.json({ height: user.height });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
