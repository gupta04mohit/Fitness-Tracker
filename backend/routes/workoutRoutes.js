const express = require('express');
const Workout = require('../models/Workout');
const Social = require('../models/Social');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

// Helper to seed/init workouts if they don't exist
const initializeWorkouts = async (userId) => {
  const defaultPlan = [
    { dayOfWeek: 'Monday', targetMuscles: 'Chest & Triceps', exercises: [ {name: 'Bench Press', sets: 4, reps: 10}, {name: 'Incline Dumbbell Press', sets: 4, reps: 10}, {name: 'Tricep Pushdown', sets: 4, reps: 12}, {name: 'Overhead Tricep Extension', sets: 3, reps: 12} ]},
    { dayOfWeek: 'Tuesday', targetMuscles: 'Back & Biceps', exercises: [ {name: 'Pull-ups', sets: 4, reps: 10}, {name: 'Barbell Row', sets: 4, reps: 10}, {name: 'Bicep Curls', sets: 4, reps: 12}, {name: 'Hammer Curls', sets: 3, reps: 12} ]},
    { dayOfWeek: 'Wednesday', targetMuscles: 'Shoulders & Legs', exercises: [ {name: 'Overhead Press', sets: 4, reps: 10}, {name: 'Lateral Raises', sets: 4, reps: 15}, {name: 'Squats', sets: 4, reps: 10}, {name: 'Leg Press', sets: 4, reps: 12} ]},
    { dayOfWeek: 'Thursday', targetMuscles: 'Chest & Triceps', exercises: [ {name: 'Dumbbell Bench Press', sets: 4, reps: 10}, {name: 'Chest Flyes', sets: 4, reps: 12}, {name: 'Skull Crushers', sets: 4, reps: 12}, {name: 'Dips', sets: 3, reps: 12} ]},
    { dayOfWeek: 'Friday', targetMuscles: 'Back & Biceps', exercises: [ {name: 'Lat Pulldown', sets: 4, reps: 12}, {name: 'Seated Cable Row', sets: 4, reps: 12}, {name: 'Preacher Curls', sets: 4, reps: 10}, {name: 'Concentration Curls', sets: 3, reps: 12} ]},
    { dayOfWeek: 'Saturday', targetMuscles: 'Shoulders & Legs', exercises: [ {name: 'Arnold Press', sets: 4, reps: 10}, {name: 'Front Raises', sets: 4, reps: 12}, {name: 'Lunges', sets: 4, reps: 12}, {name: 'Leg Extensions', sets: 4, reps: 15} ]},
    { dayOfWeek: 'Sunday', targetMuscles: 'Full Body Circuit', exercises: [ {name: 'Push-ups', sets: 3, reps: 20}, {name: 'Bodyweight Squats', sets: 3, reps: 25}, {name: 'Plank', sets: 3, reps: 1}, {name: 'Burpees', sets: 3, reps: 10} ]}
  ];
  
  for (const plan of defaultPlan) {
    await Workout.create({ user: userId, ...plan });
  }
};

// Check for 12-hour reset
const checkAndResetExercises = async (workout) => {
  let modified = false;
  const now = new Date();
  
  workout.exercises.forEach(ex => {
    if (ex.isDone && ex.lastCompletedAt) {
      const diffHours = Math.abs(now - new Date(ex.lastCompletedAt)) / 36e5;
      if (diffHours >= 12) {
        ex.isDone = false;
        ex.lastCompletedAt = null;
        modified = true;
      }
    }
  });
  
  if (modified) {
    await workout.save();
  }
  return workout;
};

// Get all workouts for current user
router.get('/', protect, async (req, res) => {
  try {
    let workouts = await Workout.find({ user: req.user._id });
    if (workouts.length === 0) {
      await initializeWorkouts(req.user._id);
      workouts = await Workout.find({ user: req.user._id });
    }
    
    // Process 12-hour resets before returning
    const updatedWorkouts = [];
    for (let w of workouts) {
      updatedWorkouts.push(await checkAndResetExercises(w));
    }
    
    res.json(updatedWorkouts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Mark exercise as done
router.post('/:workoutId/exercises/:exerciseId/toggle', protect, async (req, res) => {
  try {
    const { weight } = req.body;
    const workout = await Workout.findOne({ _id: req.params.workoutId, user: req.user._id });
    if (!workout) return res.status(404).json({ message: 'Workout not found' });
    
    const exercise = workout.exercises.id(req.params.exerciseId);
    if (!exercise) return res.status(404).json({ message: 'Exercise not found' });
    
    exercise.isDone = !exercise.isDone;
    exercise.lastCompletedAt = exercise.isDone ? new Date() : null;
    
    if (weight) {
      exercise.lastWeight = exercise.currentWeight;
      exercise.currentWeight = Number(weight);
    }
    
    await workout.save();

    // Gamification Logics
    if (exercise.isDone) {
      const user = await require('../models/User').findById(req.user._id);
      user.xp += 10;
      
      // Level up logic (every 100 xp)
      if (user.xp >= user.level * 100) {
        user.level += 1;
      }

      // Streak & History logic
      const now = new Date();
      const dateString = now.toISOString().split('T')[0];
      
      if (!user.workoutHistory.includes(dateString)) {
        user.workoutHistory.push(dateString);
      }

      const lastActive = user.lastActiveDate;
      if (!lastActive) {
        user.currentStreak = 1;
      } else {
        const diffHours = (now - lastActive) / 36e5;
        if (diffHours >= 12 && diffHours <= 48) {
          user.currentStreak += 1; // within streak window
        } else if (diffHours > 48) {
          user.currentStreak = 1; // streak broken
        }
      }
      user.lastActiveDate = now;
      await user.save();
    }

    res.json(workout);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get progress
router.get('/progress', protect, async (req, res) => {
  try {
    const workouts = await Workout.find({ user: req.user._id });
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    
    let totalWeekly = 0;
    let completedWeekly = 0;
    let totalToday = 0;
    let completedToday = 0;
    
    workouts.forEach(w => {
      // First ensure they are reset if needed
      checkAndResetExercises(w);
      const isToday = w.dayOfWeek === today;
      w.exercises.forEach(ex => {
        totalWeekly++;
        if (ex.isDone) completedWeekly++;
        if (isToday) {
          totalToday++;
          if (ex.isDone) completedToday++;
        }
      });
    });
    
    res.json({
      daily: totalToday > 0 ? Math.round((completedToday / totalToday) * 100) : 0,
      weekly: totalWeekly > 0 ? Math.round((completedWeekly / totalWeekly) * 100) : 0,
      completedToday,
      totalToday
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add new custom exercise to a workout day
router.post('/:workoutId/exercises/add', protect, async (req, res) => {
  try {
    const { name, sets, reps } = req.body;
    const workout = await Workout.findOne({ _id: req.params.workoutId, user: req.user._id });
    if (!workout) return res.status(404).json({ message: 'Workout not found' });
    
    workout.exercises.push({ name, sets: Number(sets) || 3, reps: Number(reps) || 10 });
    await workout.save();
    
    res.json(workout);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Remove an exercise from a workout day
router.delete('/:workoutId/exercises/:exerciseId/remove', protect, async (req, res) => {
  try {
    const workout = await Workout.findOne({ _id: req.params.workoutId, user: req.user._id });
    if (!workout) return res.status(404).json({ message: 'Workout not found' });
    
    workout.exercises = workout.exercises.filter(ex => ex._id.toString() !== req.params.exerciseId);
    await workout.save();
    
    res.json(workout);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Apply Workout Template (PPL, Bro Split)
router.post('/template', protect, async (req, res) => {
  try {
    const { templateName } = req.body;
    // Wipe current week (basic reset)
    await Workout.deleteMany({ user: req.user._id });

    const templates = {
      'PPL': [
        { day: 'Monday', exercises: [{ name: 'Bench Press', category: 'Chest' }, { name: 'Overhead Press', category: 'Shoulders' }, { name: 'Triceps Extension', category: 'Arms' }] },
        { day: 'Tuesday', exercises: [{ name: 'Deadlift', category: 'Back' }, { name: 'Pull Ups', category: 'Back' }, { name: 'Bicep Curls', category: 'Arms' }] },
        { day: 'Wednesday', exercises: [{ name: 'Squats', category: 'Legs' }, { name: 'Leg Press', category: 'Legs' }, { name: 'Calf Raises', category: 'Legs' }] },
        { day: 'Thursday', exercises: [{ name: 'Rest', category: 'Rest' }] },
        { day: 'Friday', exercises: [{ name: 'Incline Bench Press', category: 'Chest' }, { name: 'Lateral Raises', category: 'Shoulders' }] },
        { day: 'Saturday', exercises: [{ name: 'Barbell Rows', category: 'Back' }, { name: 'Face Pulls', category: 'Shoulders' }] },
        { day: 'Sunday', exercises: [{ name: 'Romanian Deadlift', category: 'Legs' }, { name: 'Leg Extensions', category: 'Legs' }] }
      ],
      'BroSplit': [
        { day: 'Monday', exercises: [{ name: 'Bench Press', category: 'Chest' }, { name: 'Incline Dumbbell Press', category: 'Chest' }, { name: 'Chest Flyes', category: 'Chest' }] },
        { day: 'Tuesday', exercises: [{ name: 'Lat Pulldown', category: 'Back' }, { name: 'Barbell Rows', category: 'Back' }, { name: 'Deadlift', category: 'Back' }] },
        { day: 'Wednesday', exercises: [{ name: 'Squats', category: 'Legs' }, { name: 'Leg Press', category: 'Legs' }] },
        { day: 'Thursday', exercises: [{ name: 'Overhead Press', category: 'Shoulders' }, { name: 'Lateral Raises', category: 'Shoulders' }] },
        { day: 'Friday', exercises: [{ name: 'Barbell Curls', category: 'Arms' }, { name: 'Triceps Pushdown', category: 'Arms' }] },
        { day: 'Saturday', exercises: [{ name: 'Rest', category: 'Rest' }] },
        { day: 'Sunday', exercises: [{ name: 'Rest', category: 'Rest' }] }
      ]
    };

    const targetTemplate = templates[templateName];
    if (!targetTemplate) return res.status(400).json({ message: 'Template not found' });

    for (const day of targetTemplate) {
      await Workout.create({ user: req.user._id, day: day.day, exercises: day.exercises });
    }
    
    await Social.create({ user: req.user._id, actionText: `started a new ${templateName} routine!`, icon: '🗓️' });

    res.json({ message: 'Template Applied!' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get Personal Records (heaviest weight per exercise)
router.get('/prs', protect, async (req, res) => {
  try {
    const workouts = await Workout.find({ user: req.user._id });
    const prMap = {};  // { exerciseName: maxWeight }
    
    workouts.forEach(w => {
      w.exercises.forEach(ex => {
        const name = ex.name;
        const weight = ex.currentWeight || 0;
        if (!prMap[name] || weight > prMap[name]) {
          prMap[name] = weight;
        }
      });
    });

    // Convert to sorted array, filter out zero-weight exercises
    const prs = Object.entries(prMap)
      .filter(([_, w]) => w > 0)
      .map(([name, weight]) => ({ name, weight }))
      .sort((a, b) => b.weight - a.weight);

    res.json(prs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
