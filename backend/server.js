const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const authRoutes = require('./routes/authRoutes');
const workoutRoutes = require('./routes/workoutRoutes');
const integrationRoutes = require('./routes/integrationRoutes');
const userRoutes = require('./routes/userRoutes');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/smart-gym-tracker')
  .then(() => console.log('MongoDB Connected successfully to Cloud/Local'))
  .catch(async err => {
    console.error('MongoDB connection error with primary URI:', err.message);
    console.log('Attempting to fallback to Local MongoDB...');
    try {
      await mongoose.connect('mongodb://127.0.0.1:27017/smart-gym-tracker');
      console.log('MongoDB Connected to Local Fallback');
    } catch (fallbackErr) {
      console.error('Local MongoDB fallback also failed:', fallbackErr.message);
    }
  });

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api', integrationRoutes);
app.use('/api/users', userRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
