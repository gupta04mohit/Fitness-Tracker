import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const Profile = () => {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [prs, setPrs] = useState([]);

  // BMI Calculator state
  const [bmiHeight, setBmiHeight] = useState('');
  const [bmiWeight, setBmiWeight] = useState('');
  const [bmiResult, setBmiResult] = useState(null);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await axios.get(import.meta.env.VITE_API_URL + '/api/users/stats', config);
      
      setUserData(res.data);
      if (res.data.theme) {
        document.documentElement.setAttribute('data-theme', res.data.theme);
      }

      // Fetch PRs
      try {
        const prRes = await axios.get(import.meta.env.VITE_API_URL + '/api/workouts/prs', config);
        setPrs(prRes.data);
      } catch(e) { console.log('PR fetch skipped'); }

      setLoading(false);
    } catch (error) {
      console.error('Error fetching profile data', error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleThemeChange = async (newTheme) => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(import.meta.env.VITE_API_URL + '/api/users/theme', { theme: newTheme }, config);
      document.documentElement.setAttribute('data-theme', newTheme);
      fetchData();
    } catch (error) {
      console.error('Error changing theme', error);
    }
  };

  const handleUpdateTargets = async (e) => {
    e.preventDefault();
    const cal = e.target.cal.value;
    const pro = e.target.pro.value;
    const carb = e.target.carb.value;
    const fat = e.target.fat.value;

    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(import.meta.env.VITE_API_URL + '/api/users/targets', { caloriesGoal: cal, proteinGoal: pro, carbsGoal: carb, fatsGoal: fat }, config);
      alert("Macro Targets Updated!");
      fetchData();
    } catch (error) {
      console.error('Error updating targets', error);
    }
  };

  const handleLogMeasurements = async () => {
    const chest = prompt("Chest (inches):");
    const waist = prompt("Waist (inches):");
    const arms = prompt("Arms (inches):");
    const thighs = prompt("Thighs (inches):");
    
    if(!chest && !waist && !arms && !thighs) return;
    
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post(import.meta.env.VITE_API_URL + '/api/users/measurements', { chest, waist, arms, thighs }, config);
      fetchData();
    } catch (error) {
      console.error('Error logging measurements:', error);
    }
  };

  const handleExportData = async () => {
    try {
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await axios.get(import.meta.env.VITE_API_URL + '/api/users/export', config);
      const { profile, workouts } = res.data;

      const doc = new jsPDF();

      doc.setFontSize(20);
      doc.text("Smart Gym Tracker: Personal Report", 14, 22);

      doc.setFontSize(12);
      doc.text(`Account Details:`, 14, 32);
      doc.setFontSize(10);
      doc.text(`Username: ${profile.username}`, 14, 40);
      doc.text(`Current Rank: Level ${profile.level}`, 14, 46);
      doc.text(`Streak: ${profile.currentStreak} Days`, 14, 52);
      doc.text(`Total Workouts: ${profile.workoutHistory?.length || 0}`, 14, 58);

      doc.setFontSize(12);
      doc.text(`Nutrition Targets:`, 14, 68);
      doc.setFontSize(10);
      doc.text(`Calories: ${profile.caloriesGoal} kcal`, 14, 76);
      doc.text(`Protein: ${profile.proteinGoal}g | Carbs: ${profile.carbsGoal}g | Fats: ${profile.fatsGoal}g`, 14, 82);

      let currentY = 92;

      if (profile.achievements && profile.achievements.length > 0) {
        autoTable(doc, {
          startY: currentY,
          head: [['Achievement Name', 'Description']],
          body: profile.achievements.map((a) => [a.name, a.desc]),
          margin: { top: 10 },
          styles: { fontSize: 10 }
        });
        currentY = doc.lastAutoTable.finalY + 10;
      }

      if (profile.measurementsHistory && profile.measurementsHistory.length > 0) {
        autoTable(doc, {
          startY: currentY,
          head: [['Date Logged', 'Chest (in)', 'Waist (in)', 'Arms (in)']],
          body: profile.measurementsHistory.map((m) => [
            new Date(m.date).toLocaleDateString(),
            m.chest || '-',
            m.waist || '-',
            m.arms || '-'
          ]),
          margin: { top: 10 },
          styles: { fontSize: 10 }
        });
        currentY = doc.lastAutoTable.finalY + 10;
      }

      if (workouts && workouts.length > 0) {
        autoTable(doc, {
          startY: currentY,
          head: [['Day', 'Exercise', 'Status']],
          body: workouts.flatMap(w => 
            w.exercises.map(e => [
              w.day,
              e.name,
              e.isCompleted ? 'Completed' : 'Pending'
            ])
          ),
          margin: { top: 10 },
          styles: { fontSize: 10 }
        });
      }

      doc.save(`smart-gym-report-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error('Error exporting data', error);
      alert("Failed to export PDF format.");
    }
  };

  // BMI Calculation
  const handleCalcBMI = (e) => {
    e.preventDefault();
    const h = parseFloat(bmiHeight) / 100; // cm to m
    const w = parseFloat(bmiWeight);
    if (!h || !w) return;
    const bmi = (w / (h * h)).toFixed(1);
    let category = '';
    let color = '';
    if (bmi < 18.5) { category = 'Underweight'; color = '#3b82f6'; }
    else if (bmi < 25) { category = 'Normal'; color = '#22c55e'; }
    else if (bmi < 30) { category = 'Overweight'; color = '#f59e0b'; }
    else { category = 'Obese'; color = '#ef4444'; }
    // Estimated body fat % (Deurenberg formula)
    const bodyFat = (1.20 * bmi + 0.23 * 25 - 10.8 * 1 - 5.4).toFixed(1); // assume age 25, male
    setBmiResult({ bmi, category, color, bodyFat });
  };

  if (loading) return <div className="text-center mt-6">Loading Profile...</div>;

  return (
    <div className="animate-slide-up dashboard-grid" style={{ gridTemplateColumns: '1fr' }}>
      {/* Gamification Core */}
      <div className="glass-panel text-center" style={{ padding: '2rem', background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.2), rgba(99, 102, 241, 0.2))' }}>
        <h1 style={{ fontSize: '3rem', margin: 0 }}>🎖️</h1>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, margin: '0.5rem 0', color: 'var(--primary)' }}>{userData.rankTitle}</h2>
        <h3 style={{ margin: 0, fontWeight: 400 }}>{userData.username}</h3>
        
        <div style={{ display: 'flex', justifyContent: 'center', gap: '3rem', marginTop: '2rem' }}>
          <div>
            <p style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: 0 }}>Level {userData.level}</p>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>{userData.xp} / {userData.level * 100} XP</p>
          </div>
          <div>
            <p style={{ fontSize: '1.5rem', fontWeight: 'bold', margin: 0 }}>🔥 {userData.currentStreak}</p>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>Current Streak</p>
          </div>
        </div>
      </div>

      {/* PR Wall */}
      {prs.length > 0 && (
        <div className="glass-panel" style={{ background: 'linear-gradient(135deg, rgba(234,179,8,0.1), rgba(251,191,36,0.15))' }}>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>🏅 Personal Records</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '1rem' }}>
            {prs.slice(0, 8).map((pr, i) => (
              <div key={pr.name} style={{
                background: i === 0 ? 'linear-gradient(135deg, rgba(234,179,8,0.3), rgba(251,191,36,0.2))' : 'rgba(255,255,255,0.05)',
                padding: '1rem', borderRadius: '0.75rem', textAlign: 'center',
                border: i === 0 ? '2px solid #fbbf24' : '1px solid var(--glass-border)',
                transition: 'transform 0.2s',
              }}>
                <div style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>{i === 0 ? '👑' : '🥇'}</div>
                <div style={{ fontWeight: 'bold', fontSize: '1.3rem', color: i === 0 ? '#fbbf24' : 'var(--primary)' }}>{pr.weight} lbs</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{pr.name}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Achievements Gallery */}
      {userData.achievements && userData.achievements.length > 0 && (
        <div className="glass-panel">
          <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>🏆 Achievements</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '1rem' }}>
            {userData.achievements.map(ach => (
              <div key={ach.id} style={{ 
                background: 'rgba(255,255,255,0.05)', padding: '1rem', 
                borderRadius: '0.5rem', textAlign: 'center', border: '1px solid var(--glass-border)' 
              }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{ach.icon}</div>
                <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{ach.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{ach.desc}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Heatmap / History */}
      <div className="glass-panel">
        <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Workout History Heatmap</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {Array.from({ length: 30 }).map((_, i) => {
            const d = new Date();
            d.setDate(d.getDate() - (29 - i));
            const dateStr = d.toISOString().split('T')[0];
            const isActive = userData.workoutHistory?.includes(dateStr);
            return (
              <div 
                key={dateStr}
                title={dateStr}
                style={{ 
                  width: '20px', height: '20px', borderRadius: '4px',
                  background: isActive ? 'var(--primary)' : 'rgba(255,255,255,0.1)',
                  transition: 'background 0.3s'
                }} 
              />
            );
          })}
        </div>
        <p className="text-muted mt-2 text-sm">Last 30 days activity</p>
      </div>

      {/* Body Metrics Chart */}
      <div className="glass-panel">
        <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Body Weight Trend</h3>
        {userData.weightHistory && userData.weightHistory.length > 0 ? (
          <div style={{ height: '300px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={userData.weightHistory} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <Line type="monotone" dataKey="weight" stroke="#a855f7" strokeWidth={3} dot={{ r: 4 }} />
                <CartesianGrid stroke="var(--glass-border)" strokeDasharray="5 5" />
                <XAxis dataKey="date" tickFormatter={(tick) => new Date(tick).toLocaleDateString()} stroke="var(--text-muted)" />
                <YAxis stroke="var(--text-muted)" domain={['dataMin - 5', 'dataMax + 5']} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-color)', border: '1px solid var(--glass-border)' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-muted">No weight data logged yet. Log it on the dashboard!</p>
        )}
      </div>

      {/* Body Measurements Chart */}
      <div className="glass-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1.25rem', margin: 0 }}>Measurements Trend</h3>
          <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }} onClick={handleLogMeasurements}>
            + Log Tape
          </button>
        </div>
        {userData.measurementsHistory && userData.measurementsHistory.length > 0 ? (
          <div style={{ height: '300px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={userData.measurementsHistory} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <Line type="monotone" dataKey="chest" stroke="#f43f5e" name="Chest" strokeWidth={2} />
                <Line type="monotone" dataKey="waist" stroke="#eab308" name="Waist" strokeWidth={2} />
                <Line type="monotone" dataKey="arms" stroke="#3b82f6" name="Arms" strokeWidth={2} />
                <CartesianGrid stroke="var(--glass-border)" strokeDasharray="5 5" />
                <XAxis dataKey="date" tickFormatter={(tick) => new Date(tick).toLocaleDateString()} stroke="var(--text-muted)" />
                <YAxis stroke="var(--text-muted)" />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-color)', border: '1px solid var(--glass-border)' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-muted">No measurements logged yet.</p>
        )}
      </div>

      {/* BMI Calculator + Diet Targets Row */}
      <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
        {/* BMI Calculator */}
        <div className="glass-panel" style={{ flex: 1, minWidth: '280px', background: 'linear-gradient(135deg, rgba(59,130,246,0.1), rgba(34,197,94,0.1))' }}>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>📊 BMI & Body Fat</h3>
          <form onSubmit={handleCalcBMI} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label>Height (cm)</label>
              <input type="number" value={bmiHeight} onChange={e => setBmiHeight(e.target.value)} className="form-input" style={{ width: '100px', padding: '0.5rem' }} required />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label>Weight (kg)</label>
              <input type="number" step="0.1" value={bmiWeight} onChange={e => setBmiWeight(e.target.value)} className="form-input" style={{ width: '100px', padding: '0.5rem' }} required />
            </div>
            <button className="btn btn-primary" style={{ padding: '0.5rem' }}>Calculate</button>
          </form>
          {bmiResult && (
            <div style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '0.5rem', textAlign: 'center' }}>
              <p style={{ margin: 0, fontSize: '2rem', fontWeight: 'bold', color: bmiResult.color }}>{bmiResult.bmi}</p>
              <p style={{ margin: '0.25rem 0', fontWeight: 600, color: bmiResult.color }}>{bmiResult.category}</p>
              <p className="text-muted" style={{ margin: 0, fontSize: '0.85rem' }}>Est. Body Fat: ~{bmiResult.bodyFat}%</p>
            </div>
          )}
        </div>

        {/* Settings Tab */}
        <div className="glass-panel" style={{ flex: 1, minWidth: '280px' }}>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Diet Targets</h3>
          <form onSubmit={handleUpdateTargets} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label>Calories Limit:</label>
              <input type="number" name="cal" defaultValue={userData.caloriesGoal} style={{ width: '80px', padding: '0.25rem', borderRadius: '4px' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label>Protein Goal (g):</label>
              <input type="number" name="pro" defaultValue={userData.proteinGoal} style={{ width: '80px', padding: '0.25rem', borderRadius: '4px' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label>Carbs Goal (g):</label>
              <input type="number" name="carb" defaultValue={userData.carbsGoal} style={{ width: '80px', padding: '0.25rem', borderRadius: '4px' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label>Fats Goal (g):</label>
              <input type="number" name="fat" defaultValue={userData.fatsGoal} style={{ width: '80px', padding: '0.25rem', borderRadius: '4px' }} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: '0.5rem', padding: '0.5rem' }}>Save Diet Goals</button>
          </form>
        </div>
      </div>

      {/* Global Settings */}
      <div className="glass-panel">
        <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Global Options</h3>
        
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
          <button className={`btn ${userData.theme === 'dark' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => handleThemeChange('dark')}>
            Dark Base
          </button>
          <button className={`btn ${userData.theme === 'light' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => handleThemeChange('light')}>
            Clean Light
          </button>
          <button className={`btn ${userData.theme === 'neon' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => handleThemeChange('neon')}>
            Cyberpunk
          </button>
        </div>

        <button className="btn btn-secondary" onClick={handleExportData}>
          📥 Download My Account Data (PDF Report)
        </button>
      </div>
    </div>
  );
};

export default Profile;
