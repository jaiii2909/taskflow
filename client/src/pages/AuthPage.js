import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { login, register } from '../api';
import { Alert } from '../components/UI';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('admin@demo.com');
  const [password, setPassword] = useState('admin123');
  const [role, setRole] = useState('Member');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginUser } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let res;
      if (mode === 'login') {
        res = await login(email, password);
      } else {
        if (!name.trim()) return setError('Name is required');
        res = await register({ name, email, password, role });
      }
      loginUser(res.data.token, res.data.user);
      navigate('/dashboard');
    } catch (e) {
      setError(e.response?.data?.error || 'Something went wrong');
    } finally { setLoading(false); }
  };

  const switchMode = (m) => {
    setMode(m); setError('');
    if (m === 'login') { setEmail('admin@demo.com'); setPassword('admin123'); }
    else { setEmail(''); setPassword(''); }
  };

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-logo">Task<span>Flow</span></div>
        <div className="auth-sub">Project management for modern teams</div>

        <div className="auth-tabs">
          <button className={`auth-tab ${mode === 'login' ? 'active' : ''}`} onClick={() => switchMode('login')}>Login</button>
          <button className={`auth-tab ${mode === 'signup' ? 'active' : ''}`} onClick={() => switchMode('signup')}>Sign Up</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <Alert msg={error} />
            {mode === 'signup' && (
              <div className="field">
                <label>Full Name</label>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name" autoFocus />
              </div>
            )}
            <div className="field">
              <label>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" />
            </div>
            <div className="field">
              <label>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
            </div>
            {mode === 'signup' && (
              <div className="field">
                <label>Role</label>
                <select value={role} onChange={e => setRole(e.target.value)}>
                  <option value="Member">Member</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
            )}
            <button type="submit" className="btn btn-primary w-full" style={{ justifyContent: 'center', marginTop: 4 }} disabled={loading}>
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </div>
        </form>

        <div className="auth-hint">
          Demo logins:<br />
          <strong>admin@demo.com</strong> / admin123 (Admin)<br />
          <strong>member@demo.com</strong> / pass123 (Member)
        </div>
      </div>
    </div>
  );
}
