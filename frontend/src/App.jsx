import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import Login from './pages/Login';
import Register from './pages/Register';
import './index.css';

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <Router>
      <div className="app-container">
        <header className="app-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '2rem' }}>
            <h1>Smart Gym Tracker</h1>
            {localStorage.getItem('token') && (
              <nav style={{ display: 'flex', gap: '1rem' }}>
                <Link to="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 600 }}>Dashboard</Link>
                <Link to="/profile" style={{ color: 'var(--text-color)', textDecoration: 'none', fontWeight: 600 }}>Profile</Link>
              </nav>
            )}
          </div>
          {localStorage.getItem('token') && (
            <button 
              className="btn btn-secondary btn-logout"
              onClick={() => {
                localStorage.removeItem('token');
                window.location.href = '/login';
              }}>
              Logout
            </button>
          )}
        </header>
        <main className="app-main">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
