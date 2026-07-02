const mongoose = require('mongoose');

// Connect to Local MongoDB since we are using fallback
mongoose.connect('mongodb+srv://gupta04mohit_gymTracker:GymTrackerMohitGupta@cluster1.skiuits.mongodb.net/?appName=Cluster1')
  .then(async () => {
    console.log('Connected to local db. Purging workouts...');
    const db = mongoose.connection.db;
    const collections = await db.listCollections({ name: 'workouts' }).toArray();
    if (collections.length > 0) {
      await db.collection('workouts').drop();
      console.log('Workouts dropped.');
    } else {
      console.log('Workouts collection not found.');
    }
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
