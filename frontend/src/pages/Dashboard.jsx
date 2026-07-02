import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import ExerciseCard from '../components/ExerciseCard';
import ProgressBar from '../components/ProgressBar';

const Dashboard = () => {
  const [workouts, setWorkouts] = useState([]);
  const [progress, setProgress] = useState({ daily: 0, weekly: 0 });
  const [userData, setUserData] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [socialFeed, setSocialFeed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [restTime, setRestTime] = useState(0);

  // 1RM calculator state
  const [calcWeight, setCalcWeight] = useState('');
  const [calcReps, setCalcReps] = useState('');
  const [rmResult, setRmResult] = useState(null);

  // Plate Calculator state
  const [plateTarget, setPlateTarget] = useState('');
  const [plateResult, setPlateResult] = useState(null);

  // Hydration state (loaded from userData)
  // Cardio state
  const [volumeData, setVolumeData] = useState(null);

  // Session Timer state
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionPaused, setSessionPaused] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);

  // Motivational Quotes
  const quotes = [
    { text: "The last three or four reps is what makes the muscle grow.", author: "Arnold Schwarzenegger" },
    { text: "Everybody wants to be a bodybuilder, but nobody wants to lift no heavy-ass weights.", author: "Ronnie Coleman" },
    { text: "The only person you are destined to become is the person you decide to be.", author: "Ralph Waldo Emerson" },
    { text: "Success isn't always about greatness. It's about consistency.", author: "Dwayne Johnson" },
    { text: "The pain you feel today will be the strength you feel tomorrow.", author: "Arnold Schwarzenegger" },
    { text: "Don't count the days, make the days count.", author: "Muhammad Ali" },
    { text: "You miss 100% of the shots you don't take.", author: "Wayne Gretzky" },
    { text: "The body achieves what the mind believes.", author: "Napoleon Hill" },
    { text: "No pain, no gain. Shut up and train.", author: "Unknown" },
    { text: "When you want to succeed as bad as you want to breathe, then you'll be successful.", author: "Eric Thomas" },
    { text: "The only way to define your limits is by going beyond them.", author: "Arthur C. Clarke" },
    { text: "Strength does not come from the physical capacity. It comes from an indomitable will.", author: "Mahatma Gandhi" },
    { text: "Train insane or remain the same.", author: "Jillian Michaels" },
    { text: "What hurts today makes you stronger tomorrow.", author: "Jay Cutler" },
    { text: "The successful warrior is the average man, with laser-like focus.", author: "Bruce Lee" },
    { text: "I don't count my sit-ups. I only start counting when it hurts.", author: "Muhammad Ali" },
    { text: "Take care of your body. It's the only place you have to live.", author: "Jim Rohn" },
    { text: "If something stands between you and your success, move it.", author: "Dwayne Johnson" },
    { text: "Your body can stand almost anything. It's your mind that you have to convince.", author: "David Goggins" },
    { text: "Suffer the pain of discipline or suffer the pain of regret.", author: "Jim Rohn" },
    { text: "Once you learn to quit, it becomes a habit.", author: "Vince Lombardi" },
    { text: "I hated every minute of training, but I said, 'Don't quit.'", author: "Muhammad Ali" },
    { text: "The iron never lies to you.", author: "Henry Rollins" },
    { text: "You don't have to be extreme, just consistent.", author: "Unknown" },
    { text: "Champions are made from something deep inside them — a desire, a dream, a vision.", author: "Muhammad Ali" },
    { text: "Action is the foundational key to all success.", author: "Pablo Picasso" },
    { text: "We are what we repeatedly do. Excellence is not an act, but a habit.", author: "Aristotle" },
    { text: "The clock is ticking. Are you becoming the person you want to be?", author: "Greg Plitt" },
    { text: "Light weight, baby!", author: "Ronnie Coleman" },
    { text: "Yeah buddy!", author: "Ronnie Coleman" }
  ];
  const dailyQuote = quotes[new Date().getDate() % quotes.length];

  // Rest timer effect
  useEffect(() => {
    let interval = null;
    if (restTime > 0) {
      interval = setInterval(() => {
        setRestTime(prev => prev - 1);
      }, 1000);
    } else if (restTime === 0) {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [restTime]);

  // Session timer effect
  useEffect(() => {
    let interval = null;
    if (sessionActive && !sessionPaused) {
      interval = setInterval(() => {
        setSessionSeconds(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [sessionActive, sessionPaused]);

  const formatSessionTime = (totalSec) => {
    const h = Math.floor(totalSec / 3600).toString().padStart(2, '0');
    const m = Math.floor((totalSec % 3600) / 60).toString().padStart(2, '0');
    const s = (totalSec % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const handleEndSession = async () => {
    if (sessionSeconds < 10) { setSessionActive(false); setSessionSeconds(0); return; }
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(import.meta.env.VITE_API_URL + '/api/users/session', { durationSeconds: sessionSeconds }, config);
    } catch(e) { console.error(e); }
    setSessionActive(false);
    setSessionPaused(false);
    setSessionSeconds(0);
    alert(`Session saved! Duration: ${formatSessionTime(sessionSeconds)}`);
  };
  
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      const [workoutsRes, progressRes, userRes, leaderRes, socialRes] = await Promise.all([
        axios.get(import.meta.env.VITE_API_URL + '/api/workouts', config),
        axios.get(import.meta.env.VITE_API_URL + '/api/workouts/progress', config),
        axios.get(import.meta.env.VITE_API_URL + '/api/users/stats', config),
        axios.get(import.meta.env.VITE_API_URL + '/api/users/leaderboard', config),
        axios.get(import.meta.env.VITE_API_URL + '/api/users/social', config)
      ]);
      
      setWorkouts(workoutsRes.data);
      setProgress(progressRes.data);
      setUserData(userRes.data);
      setLeaderboard(leaderRes.data);
      setSocialFeed(socialRes.data);
      if (userRes.data.theme) document.documentElement.setAttribute('data-theme', userRes.data.theme);

      // Fetch volume data
      try {
        const volRes = await axios.get(import.meta.env.VITE_API_URL + '/api/users/volume', config);
        setVolumeData(volRes.data);
      } catch(e) { console.log('Volume fetch skipped'); }

      setLoading(false);
    } catch (error) {
      console.error('Error fetching data', error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleExercise = async (workoutId, exerciseId, weight) => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      // Optimistic URL update
      setWorkouts(prevWorkouts => prevWorkouts.map(w => {
        if (w._id === workoutId) {
          const updatedExercises = w.exercises.map(ex => 
            ex._id === exerciseId ? { ...ex, isDone: !ex.isDone } : ex
          );
          return { ...w, exercises: updatedExercises };
        }
        return w;
      }));

      await axios.post(`${import.meta.env.VITE_API_URL}/api/workouts/${workoutId}/exercises/${exerciseId}/toggle`, { weight }, config);
      
      // Start 60-second rest timer
      setRestTime(60);

      // Fetch progress again after toggle
      const progRes = await axios.get(import.meta.env.VITE_API_URL + '/api/workouts/progress', config);
      const userRes = await axios.get(import.meta.env.VITE_API_URL + '/api/users/stats', config);
      setProgress(progRes.data);
      setUserData(userRes.data);
    } catch (error) {
      console.error('Error toggling exercise', error);
      // Revert on error by refetching
      fetchData();
    }
  };

  const handleLogWeight = async () => {
    const weightInput = prompt("Enter your body weight (lbs):");
    if (!weightInput || isNaN(weightInput)) return;
    
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(import.meta.env.VITE_API_URL + '/api/users/weight', { weight: Number(weightInput) }, config);
      fetchData(); // reload stats
    } catch (error) {
      console.error('Error logging weight', error);
    }
  };

  const handleAddExercise = async (workoutId) => {
    const name = prompt("Enter Exercise Name:");
    if (!name) return;
    const sets = prompt("Number of Sets:", 3);
    const reps = prompt("Number of Reps:", 10);
    
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(`${import.meta.env.VITE_API_URL}/api/workouts/${workoutId}/exercises/add`, { name, sets, reps }, config);
      fetchData();
    } catch (error) {
      console.error('Error adding exercise', error);
    }
  };

  const handleRemoveExercise = async (workoutId, exerciseId) => {
    if (!window.confirm("Delete this exercise?")) return;
    
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/workouts/${workoutId}/exercises/${exerciseId}/remove`, config);
      fetchData();
    } catch (error) {
      console.error('Error removing exercise', error);
    }
  };

  const handleLogNutrition = async () => {
    const calories = prompt("Calories eaten:");
    const protein = prompt("Protein (g):", 0);
    const carbs = prompt("Carbs (g):", 0);
    const fats = prompt("Fats (g):", 0);
    
    if (!calories) return;
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(import.meta.env.VITE_API_URL + '/api/users/nutrition', { calories, protein, carbs, fats }, config);
      fetchData();
    } catch (error) {
      console.error('Error logging nutrition', error);
    }
  };

  const handleCalculate1RM = (e) => {
    e.preventDefault();
    if(calcWeight && calcReps) {
      const w = parseFloat(calcWeight);
      const r = parseInt(calcReps);
      setRmResult(Math.round(w * (1 + (r / 30))));
    }
  };

  const handleApplyTemplate = async (templateName) => {
    if(!window.confirm(`Warning: This will overwrite your entire week with the ${templateName} template. Proceed?`)) return;
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(import.meta.env.VITE_API_URL + '/api/workouts/template', { templateName }, config);
      fetchData();
    } catch (error) {
      console.error('Error applying template', error);
    }
  };

  const handleLogRecovery = async (e) => {
    e.preventDefault();
    const hours = e.target.hours.value;
    const recoveryScore = e.target.score.value;
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(import.meta.env.VITE_API_URL + '/api/users/recovery', { hours, recoveryScore }, config);
      alert('Recovery Logged! Insight Brain updated based on fatigue.');
      fetchData();
    } catch (error) {
      console.error('Error logging recovery', error);
    }
  };

  // Plate Calculator Logic (standard 45lb barbell)
  const handlePlateCalc = (e) => {
    e.preventDefault();
    const target = parseFloat(plateTarget);
    if (!target || target < 45) { setPlateResult(null); return; }
    const perSide = (target - 45) / 2;
    const plates = [45, 35, 25, 10, 5, 2.5];
    let remaining = perSide;
    const breakdown = [];
    for (const p of plates) {
      const count = Math.floor(remaining / p);
      if (count > 0) {
        breakdown.push({ plate: p, count });
        remaining -= count * p;
      }
    }
    setPlateResult(breakdown);
  };

  // Hydration handler
  const handleLogWater = async (ml) => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(import.meta.env.VITE_API_URL + '/api/users/water', { amount: ml }, config);
      fetchData();
    } catch(e) { console.error(e); }
  };

  // Cardio handler
  const handleLogCardio = async (e) => {
    e.preventDefault();
    const steps = e.target.steps.value;
    const distanceKm = e.target.distance.value;
    const durationMin = e.target.duration.value;
    const type = e.target.type.value;
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(import.meta.env.VITE_API_URL + '/api/users/cardio', { steps, distanceKm, durationMin, type }, config);
      alert(Number(steps) >= 10000 ? '🎉 10K Steps! +50 XP bonus!' : 'Cardio logged!');
      fetchData();
    } catch(e) { console.error(e); }
  };

  if (loading) return <div className="text-center mt-6">Loading dashboard...</div>;

  const todayWorkout = workouts.find(w => w.dayOfWeek === today);
  const otherWorkouts = workouts.filter(w => w.dayOfWeek !== today);

  return (
    <div className="animate-slide-up">
      {/* Motivational Quote of the Day */}
      <div className="glass-panel mb-6" style={{ background: 'linear-gradient(135deg, rgba(234,179,8,0.15), rgba(249,115,22,0.15))', borderLeft: '4px solid #f59e0b', textAlign: 'center', padding: '1.5rem' }}>
        <p style={{ fontSize: '1.1rem', fontStyle: 'italic', margin: '0 0 0.5rem', lineHeight: 1.6 }}>"{dailyQuote.text}"</p>
        <p style={{ margin: 0, fontWeight: 'bold', color: '#f59e0b', fontSize: '0.9rem' }}>— {dailyQuote.author}</p>
      </div>

      {/* Session Timer */}
      <div className="glass-panel mb-6" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: sessionActive ? 'linear-gradient(135deg, rgba(34,197,94,0.15), rgba(16,185,129,0.15))' : undefined }}>
        <div>
          <h3 style={{ fontSize: '1.2rem', margin: '0 0 0.25rem' }}>⏱️ Workout Session</h3>
          <p className="text-muted" style={{ margin: 0, fontSize: '0.8rem' }}>{sessionActive ? (sessionPaused ? 'Paused' : 'In Progress...') : 'Not started'}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'monospace', color: sessionActive ? 'var(--primary)' : 'var(--text-muted)' }}>
            {formatSessionTime(sessionSeconds)}
          </span>
          {!sessionActive ? (
            <button className="btn btn-primary" style={{ padding: '0.5rem 1rem' }} onClick={() => setSessionActive(true)}>Start</button>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-secondary" style={{ padding: '0.5rem 0.75rem' }} onClick={() => setSessionPaused(!sessionPaused)}>
                {sessionPaused ? '▶' : '⏸'}
              </button>
              <button className="btn btn-primary" style={{ padding: '0.5rem 0.75rem', background: '#ef4444' }} onClick={handleEndSession}>
                End
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Gamification Widget & Insight */}
      {userData && (
        <div className="glass-panel mb-6" style={{ background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(168, 85, 247, 0.2))' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Level {userData.level}</h2>
              <p className="text-muted" style={{ fontSize: '0.875rem' }}>{userData.xp} / {userData.level * 100} XP</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <span style={{ fontSize: '2rem' }}>🔥</span>
              <p style={{ fontWeight: 600, margin: 0 }}>{userData.currentStreak} Day Streak</p>
            </div>
          </div>
          <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(0,0,0,0.3)', borderRadius: '0.5rem', borderLeft: '4px solid var(--primary)' }}>
            <span style={{ fontSize: '1.2rem', marginRight: '0.5rem' }}>🧠</span>
            <span style={{ fontSize: '0.9rem', fontStyle: 'italic' }}>{userData.insight}</span>
          </div>
        </div>
      )}

      {/* Rest Timer Overlay */}
      {restTime > 0 && (
        <div style={{
          position: 'fixed', bottom: '2rem', right: '2rem', background: 'var(--card-bg)', backdropFilter: 'blur(10px)',
          padding: '1rem 1.5rem', borderRadius: '1rem', border: '1px solid var(--primary)', 
          boxShadow: '0 0 20px rgba(99,102,241,0.4)', zIndex: 1000, display: 'flex', alignItems: 'center', gap: '1rem'
        }}>
          <span style={{ fontSize: '1.5rem' }}>⏱️</span>
          <div>
            <p style={{ margin: 0, fontWeight: 'bold' }}>Resting...</p>
            <p style={{ margin: 0, fontSize: '1.25rem', color: 'var(--primary)' }}>00:{restTime.toString().padStart(2, '0')}</p>
          </div>
          <button style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', fontSize: '1.2rem', marginLeft: '0.5rem' }} onClick={() => setRestTime(0)}>✕</button>
        </div>
      )}

      {/* Nutrition Widget */}
      {userData && (
        <div className="glass-panel mb-6">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Nutrition Tracker</h2>
            <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }} onClick={handleLogNutrition}>
              + Add Meal
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div style={{ textAlign: 'center', flex: 1 }}>
              <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>{userData.currentCalories}</p>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>/ {userData.caloriesGoal} kcal</p>
            </div>
            <div style={{ display: 'flex', flex: 2, justifyContent: 'space-around', alignItems: 'center' }}>
              <div style={{ textAlign: 'center' }}>
                <p style={{ margin: 0, fontWeight: 'bold' }}>{userData.protein}g</p>
                <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-muted)' }}>/ {userData.proteinGoal}g Protein</p>
              </div>
              <div style={{ textAlign: 'center' }}>
                <p style={{ margin: 0, fontWeight: 'bold' }}>{userData.carbs}g</p>
                <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-muted)' }}>/ {userData.carbsGoal}g Carbs</p>
              </div>
              <div style={{ textAlign: 'center' }}>
                <p style={{ margin: 0, fontWeight: 'bold' }}>{userData.fats}g</p>
                <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-muted)' }}>/ {userData.fatsGoal}g Fats</p>
              </div>
            </div>
          </div>
          <ProgressBar label="Daily Calories Limit" percentage={Math.min(100, Math.round((userData.currentCalories / userData.caloriesGoal) * 100))} />
        </div>
      )}

      <div className="glass-panel mb-6">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Your Progress</h2>
          <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }} onClick={handleLogWeight}>
            Log Body Weight
          </button>
        </div>
        <ProgressBar label="Daily Completion" percentage={progress.daily || 0} />
        <ProgressBar label="Weekly Progress" percentage={progress.weekly || 0} />
        
        {userData && userData.weightHistory && userData.weightHistory.length > 0 && (
          <div style={{ marginTop: '2rem', height: '200px', width: '100%' }}>
            <h3 style={{ fontSize: '1rem', marginBottom: '1rem' }}>Body Weight Trend</h3>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={userData.weightHistory} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <Line type="monotone" dataKey="weight" stroke="#a855f7" strokeWidth={3} dot={{ r: 4 }} />
                <CartesianGrid stroke="rgba(255,255,255,0.1)" strokeDasharray="5 5" />
                <XAxis dataKey="date" tickFormatter={(tick) => new Date(tick).toLocaleDateString()} stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={['dataMin - 5', 'dataMax + 5']} />
                <Tooltip contentStyle={{ backgroundColor: 'rgba(15,23,42,0.9)', border: '1px solid rgba(255,255,255,0.1)' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Tools Row: Templates + 1RM + Plate Calculator */}
      <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <div className="glass-panel" style={{ flex: 1, minWidth: '220px' }}>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>⚙️ Quick Templates</h3>
          <p className="text-muted" style={{ fontSize: '0.85rem', marginBottom: '1rem' }}>Overwrite your week with a pro structural split.</p>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button className="btn btn-secondary" onClick={() => handleApplyTemplate('PPL')}>Push/Pull/Legs</button>
            <button className="btn btn-secondary" onClick={() => handleApplyTemplate('BroSplit')}>Bro Split</button>
          </div>
        </div>

        <div className="glass-panel" style={{ flex: 1, minWidth: '220px' }}>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>💪 1RM Calculator</h3>
          <form style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }} onSubmit={handleCalculate1RM}>
            <input type="number" placeholder="Weight" value={calcWeight} onChange={e=>setCalcWeight(e.target.value)} className="form-input" style={{ width: '80px', padding: '0.5rem' }} />
            <span className="text-muted">x</span>
            <input type="number" placeholder="Reps" value={calcReps} onChange={e=>setCalcReps(e.target.value)} className="form-input" style={{ width: '80px', padding: '0.5rem' }} />
            <button className="btn btn-primary" style={{ padding: '0.5rem 1rem' }}>Calc</button>
          </form>
          {rmResult && <p style={{ marginTop: '0.5rem', color: 'var(--primary)', fontWeight: 'bold' }}>Estimated 1RM: {rmResult} lbs</p>}
        </div>

        {/* Plate Calculator */}
        <div className="glass-panel" style={{ flex: 1, minWidth: '220px' }}>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>🧮 Plate Math</h3>
          <form style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }} onSubmit={handlePlateCalc}>
            <input type="number" placeholder="Target lbs" value={plateTarget} onChange={e=>setPlateTarget(e.target.value)} className="form-input" style={{ width: '120px', padding: '0.5rem' }} />
            <button className="btn btn-primary" style={{ padding: '0.5rem 1rem' }}>Load</button>
          </form>
          <p className="text-muted" style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>Standard 45lb barbell</p>
          {plateResult && (
            <div style={{ marginTop: '0.5rem' }}>
              <p style={{ fontWeight: 'bold', color: 'var(--primary)', marginBottom: '0.25rem' }}>Per side:</p>
              {plateResult.length === 0 ? <span className="text-muted">Just the bar!</span> :
                plateResult.map((p, i) => (
                  <span key={i} style={{
                    display: 'inline-block', padding: '0.25rem 0.5rem', margin: '0.15rem',
                    background: 'rgba(99,102,241,0.2)', borderRadius: '0.375rem', fontSize: '0.8rem', fontWeight: 600
                  }}>{p.count}×{p.plate}lb</span>
                ))
              }
            </div>
          )}
        </div>
      </div>

      {/* Hydration & Cardio Row */}
      <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {/* Hydration Tracker */}
        {userData && (
          <div className="glass-panel" style={{ flex: 1, minWidth: '280px', background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.1), rgba(59, 130, 246, 0.1))' }}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>💧 Hydration</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
              <div style={{ flex: 1 }}>
                <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '999px', height: '20px', overflow: 'hidden' }}>
                  <div style={{
                    width: `${Math.min(100, Math.round((userData.waterIntake / userData.waterGoal) * 100))}%`,
                    height: '100%', borderRadius: '999px',
                    background: 'linear-gradient(90deg, #38bdf8, #3b82f6)',
                    transition: 'width 0.5s ease'
                  }} />
                </div>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {userData.waterIntake} / {userData.waterGoal} ml
                </p>
              </div>
              <span style={{ fontSize: '1.5rem' }}>{userData.waterIntake >= userData.waterGoal ? '✅' : '💧'}</span>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {[250, 500, 750].map(ml => (
                <button key={ml} className="btn btn-secondary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                  onClick={() => handleLogWater(ml)}>+{ml}ml</button>
              ))}
            </div>
          </div>
        )}

        {/* Cardio Logger */}
        <div className="glass-panel" style={{ flex: 1, minWidth: '280px', background: 'linear-gradient(135deg, rgba(34,197,94,0.1), rgba(22,163,74,0.1))' }}>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>👟 Cardio Logger</h3>
          <form onSubmit={handleLogCardio} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input type="number" name="steps" placeholder="Steps" className="form-input" style={{ flex: 1, padding: '0.5rem' }} />
              <input type="number" step="0.1" name="distance" placeholder="km" className="form-input" style={{ width: '70px', padding: '0.5rem' }} />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input type="number" name="duration" placeholder="Min" className="form-input" style={{ flex: 1, padding: '0.5rem' }} />
              <select name="type" className="form-input" style={{ width: '90px', padding: '0.5rem' }}>
                <option value="walk">Walk</option>
                <option value="run">Run</option>
                <option value="cycle">Cycle</option>
              </select>
            </div>
            <button className="btn btn-primary" style={{ padding: '0.5rem' }}>Log Cardio</button>
          </form>
        </div>
      </div>

      {/* Volume Analytics (inline summary) */}
      {volumeData && (
        <div className="glass-panel mb-6" style={{ background: 'linear-gradient(135deg, rgba(168,85,247,0.1), rgba(236,72,153,0.1))' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.2rem', margin: 0 }}>📈 Weekly Volume</h3>
            <div style={{ textAlign: 'right' }}>
              <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                {volumeData.currentWeekVolume.toLocaleString()} lbs
              </p>
              <p className="text-muted" style={{ margin: 0, fontSize: '0.75rem' }}>{volumeData.currentWeekLabel}</p>
            </div>
          </div>
          {volumeData.volumeHistory && volumeData.volumeHistory.length > 0 && (
            <div style={{ height: '150px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={volumeData.volumeHistory}>
                  <Bar dataKey="totalVolume" fill="#a855f7" radius={[4,4,0,0]} />
                  <XAxis dataKey="weekLabel" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(15,23,42,0.9)', border: '1px solid rgba(255,255,255,0.1)' }} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      <div className="dashboard-grid" style={{ marginTop: 0 }}>
        <div className="main-workout">
          {todayWorkout ? (
            <>
              <div className="glass-panel mb-6" style={{ background: 'rgba(99, 102, 241, 0.1)', borderColor: 'rgba(99, 102, 241, 0.3)' }}>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>{today}'s Workout</h2>
                <p className="text-muted mb-4">{todayWorkout.targetMuscles}</p>
                
                {todayWorkout.exercises.length > 0 ? (
                  todayWorkout.exercises.map(exercise => (
                    <div style={{ position: 'relative' }} key={exercise._id}>
                      <ExerciseCard 
                        exercise={exercise} 
                        onToggle={(exId, weight) => handleToggleExercise(todayWorkout._id, exId, weight)} 
                      />
                      <span 
                        style={{ position: 'absolute', top: '1rem', right: '1rem', cursor: 'pointer', color: '#ef4444', fontWeight: 'bold' }} 
                        onClick={() => handleRemoveExercise(todayWorkout._id, exercise._id)}>
                        ✕
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="mb-4">Rest day! Enjoy your recovery.</p>
                )}
                <button 
                  className="btn btn-secondary" 
                  style={{ width: '100%', marginTop: '1rem' }}
                  onClick={() => handleAddExercise(todayWorkout._id)}>
                  + Add Custom Exercise
                </button>
              </div>
            </>
          ) : (
            <div className="glass-panel">
              <p>No workout plan found for today.</p>
            </div>
          )}
        </div>

        <div className="upcoming-workouts hidden sm:block">
          <h3 className="mb-4" style={{ fontSize: '1.25rem' }}>Rest of the Week</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {otherWorkouts.map(workout => (
              <div key={workout._id} className="glass-panel" style={{ padding: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ fontWeight: 600 }}>{workout.dayOfWeek}</h4>
                  <span className="text-muted" style={{ fontSize: '0.875rem' }}>{workout.exercises.length} Exercises</span>
                </div>
                <p className="text-muted mt-2 mb-2" style={{ fontSize: '0.875rem' }}>{workout.targetMuscles}</p>
                {workout.exercises.length > 0 && (
                  <ul style={{ fontSize: '0.8rem', paddingLeft: '1.25rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                    {workout.exercises.map(ex => (
                      <li key={ex._id} style={{ marginBottom: '0.25rem' }}>
                        {ex.name} ({ex.sets}x{ex.reps}) 
                        <span style={{ cursor: 'pointer', color: '#ef4444', marginLeft: '0.5rem' }} onClick={() => handleRemoveExercise(workout._id, ex._id)}>
                          ✕
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '0.2rem 0.4rem', fontSize: '0.75rem', marginTop: '0.5rem' }}
                  onClick={() => handleAddExercise(workout._id)}>
                  + Add Exercise
                </button>
              </div>
            ))}
          </div>

          {/* Global Leaderboard */}
          <h3 className="mt-6 mb-4" style={{ fontSize: '1.25rem', color: 'var(--primary)' }}>🏆 Global Leaderboard</h3>
          <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
            {leaderboard.map((u, index) => (
              <div key={u._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: index < leaderboard.length - 1 ? '1px solid rgba(255,255,255,0.1)' : 'none' }}>
                <div>
                  <h4 style={{ margin: 0, fontWeight: index === 0 ? 'bold' : 'normal' }}>
                    {index === 0 ? '👑 ' : ''}{u.username}
                  </h4>
                  <p className="text-muted" style={{ margin: 0, fontSize: '0.75rem' }}>Level {u.level} • {u.xp} XP</p>
                </div>
                <div style={{ fontSize: '1rem' }}>🔥 {u.currentStreak}</div>
              </div>
            ))}
          </div>

          {/* Recovery Logger */}
          <div className="glass-panel" style={{ background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.1), rgba(59, 130, 246, 0.1))', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>🛏️ Daily Recovery</h3>
            <form onSubmit={handleLogRecovery} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="text-muted">Sleep (Hours)</span>
                <input type="number" step="0.5" name="hours" required className="form-input" style={{ width: '80px', padding: '0.5rem' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="text-muted">Fatigue (1-10)</span>
                <input type="number" min="1" max="10" name="score" required className="form-input" style={{ width: '80px', padding: '0.5rem' }} />
              </div>
              <button className="btn btn-primary" style={{ padding: '0.5rem' }}>Log Recovery</button>
            </form>
          </div>

          {/* Community Social Feed */}
          <div className="glass-panel">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>🌐 Community Feed</h3>
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {socialFeed && socialFeed.length > 0 ? socialFeed.map(feed => (
                <div key={feed._id} style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderBottom: '1px solid var(--glass-border)' }}>
                  <span style={{ fontSize: '1.2rem' }}>{feed.icon}</span>
                  <div>
                    <span style={{ fontWeight: 'bold', color: 'var(--primary)' }}>{feed.user?.username}</span>
                    <span className="text-muted" style={{ fontSize: '0.9rem', marginLeft: '0.25rem' }}>{feed.actionText}</span>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {new Date(feed.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>
              )) : (
                <p className="text-muted">No activity yet. Be the first!</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
