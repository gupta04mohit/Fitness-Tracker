import React, { useState } from 'react';
import { CheckCircle, Circle } from 'lucide-react';
import './ExerciseCard.css';

const ExerciseCard = ({ exercise, onToggle }) => {
  const [weightInput, setWeightInput] = useState(exercise.currentWeight || '');

  const handleToggle = (e) => {
    e.stopPropagation();
    onToggle(exercise._id, weightInput);
  };

  return (
    <div className={`glass-panel exercise-card ${exercise.isDone ? 'done' : ''}`}>
      <div className="exercise-info">
        <h3 className="exercise-name">{exercise.name}</h3>
        <p className="exercise-details">
          {exercise.sets} sets × {exercise.reps} reps
        </p>
        <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input 
            type="number" 
            placeholder={exercise.lastWeight ? `Last: ${exercise.lastWeight} lbs` : 'Weight (lbs)'}
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            disabled={exercise.isDone}
            style={{ 
              width: '120px', padding: '0.25rem 0.5rem', borderRadius: '4px', 
              border: '1px solid var(--glass-border)', background: 'rgba(0,0,0,0.2)', color: 'white'
            }} 
          />
        </div>
      </div>
      <div className="exercise-action">
        <button className={`btn-icon ${exercise.isDone ? 'completed-icon' : 'pending-icon'}`} onClick={handleToggle}>
          {exercise.isDone ? <CheckCircle size={28} /> : <Circle size={28} />}
        </button>
      </div>
    </div>
  );
};

export default ExerciseCard;
