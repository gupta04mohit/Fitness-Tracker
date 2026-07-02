const express = require('express');
const Workout = require('../models/Workout');
const User = require('../models/User');
const router = express.Router();

/**
 * Smart tracking readiness endpoint.
 * Accepts external fitness data and marks matching workouts as completed.
 * POST /api/fitness-data
 * Expected body: { userId, workoutType, duration, calories }
 */
router.post('/fitness-data', async (req, res) => {
  try {
    const { userId, workoutType, duration, calories } = req.body;
    
    // In a real scenario, this would have webhooks/Oauth checks.
    if (!userId || !workoutType) {
      return res.status(400).json({ message: 'Missing required data' });
    }

    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    const workout = await Workout.findOne({ user: userId, dayOfWeek: today });
    
    if (!workout) {
      return res.status(404).json({ message: 'No workout found for today' });
    }

    // Logic: if fitness data matches today's target muscle or is generic, mark all as done.
    // For simplicity, we just mark all exercises as completed.
    let updated = false;
    workout.exercises.forEach(ex => {
      if (!ex.isDone) {
        ex.isDone = true;
        ex.lastCompletedAt = new Date();
        updated = true;
      }
    });

    if (updated) {
      await workout.save();
    }

    res.json({ 
      message: 'Fitness data received and UI progress updated', 
      stats: { duration, calories, workoutType } 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
