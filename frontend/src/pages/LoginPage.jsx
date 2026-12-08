import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Sparkles, UserPlus, LogIn } from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import Parcel3DScene from '../components/Parcel3DScene';

export default function LoginPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();

  const fillDemo = (type) => {
    setMode('login');
    setError('');
    setSuccessMsg('');
    if (type === 'customer') {
      setEmail('yashvi@swiftparcel.in');
      setPassword('Customer@123');
    } else {
      setEmail('agent@swiftparcel.in');
      setPassword('Agent@123');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (mode === 'register') {
        await apiClient.post('/auth/register', { name, email, password, phone });
        setSuccessMsg('Account created! Signing you in...');
        const loginRes = await apiClient.post('/auth/login', { email, password });
        login(loginRes.data.customer, loginRes.data.token);
        navigate('/my-parcels');
      } else {
        const res = await apiClient.post('/auth/login', { email, password });
        const { customer, token } = res.data;
        login(customer, token);
        navigate(customer.role === 'agent' ? '/agent' : '/my-parcels');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="login-grid">
      <div className="hero-panel glass-panel">
        <div className="hero-pill">
          <Sparkles size={14} />
          <span>NEXT-GEN COURIER DISPATCH</span>
        </div>

        <h1 className="hero-title">
          Precision Freight.
          <br />
          <span className="gradient-text">Live 3D Telemetry.</span>
        </h1>

        <p className="hero-subtitle">
          Book express parcels with instant rupee tariff calculation, track every hub handoff in
          real time, and manage dispatch lanes without spreadsheet bottlenecks.
        </p>

        <Parcel3DScene mode="hero" serviceType="express" weightKg={4} height={290} />

        <div className="hero-stats">
          <div className="stat-box">
            <span className="stat-num mono">60s</span>
            <span className="stat-desc">Node-Cache Hub TTL</span>
          </div>
          <div className="stat-box">
            <span className="stat-num mono">1.5×</span>
            <span className="stat-desc">Express Priority Tier</span>
          </div>
          <div className="stat-box">
            <span className="stat-num mono">Async</span>
            <span className="stat-desc">EventEmitter SMS Alerts</span>
          </div>
        </div>
      </div>

      <div className="auth-panel glass-panel">
        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            <LogIn size={16} />
            <span>Sign In</span>
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            <UserPlus size={16} />
            <span>Create Account</span>
          </button>
        </div>

        <h2 className="panel-heading">
          {mode === 'login' ? 'Access SwiftParcel Console' : 'Register Customer Profile'}
        </h2>

        {mode === 'login' && (
          <div className="demo-bar">
            <span className="demo-label">Quick Demo Fill:</span>
            <button type="button" className="demo-chip" onClick={() => fillDemo('customer')}>
              Customer (Yashvi)
            </button>
            <button type="button" className="demo-chip agent" onClick={() => fillDemo('agent')}>
              Delivery Agent
            </button>
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === 'register' && (
            <>
              <div className="field-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  required
                  placeholder="e.g. Aarav Shah"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label htmlFor="phone">Phone Number</label>
                <input
                  id="phone"
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="field-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              required
              placeholder="you@swiftparcel.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="primary-btn" disabled={loading}>
            <span>
              {loading
                ? 'Authenticating...'
                : mode === 'login'
                  ? 'Enter Dispatch Portal'
                  : 'Register & Continue'}
            </span>
            <ArrowRight size={17} />
          </button>
        </form>

        <div className="security-note">
          <ShieldCheck size={15} />
          <span>Protected by bcrypt password hashing & 1-hour JWT sessions</span>
        </div>
      </div>
    </section>
  );
}
