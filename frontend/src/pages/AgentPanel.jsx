import React, { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ShieldAlert, Server, ArrowRightCircle, Loader2, Radio } from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import Parcel3DScene from '../components/Parcel3DScene';

const NEXT_STATUS_MAP = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

export default function AgentPanel() {
  const { role, token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [xCache, setXCache] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (role !== 'agent') return;
    let active = true;

    const loadAgentData = async () => {
      setLoading(true);
      try {
        const [hubRes, parcelRes] = await Promise.all([
          apiClient.get('/hubs'),
          apiClient.get('/parcels', {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        if (!active) return;
        setHubs(hubRes.data.hubs || []);
        setXCache(hubRes.headers['x-cache'] || 'MISS');
        setParcels(parcelRes.data.parcels || []);
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAgentData();
    return () => {
      active = false;
    };
  }, [role, token, logout, navigate]);

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  const handleToggleHub = async (hubId) => {
    setFeedback('');
    try {
      const res = await apiClient.patch(
        `/hubs/${hubId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = res.data.hub;
      setHubs((prev) => prev.map((h) => (h._id === updated._id ? updated : h)));
      setFeedback(`${res.data.message} — Hubs cache invalidated!`);
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Failed to update hub.');
    }
  };

  const handleAdvanceStatus = async (parcelId, nextStatus) => {
    setFeedback('');
    try {
      const res = await apiClient.patch(
        `/parcels/${parcelId}/status`,
        { status: nextStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = res.data.parcel;
      setParcels((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
      setFeedback(res.data.message);
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Status transition rejected.');
    }
  };

  return (
    <section className="page-shell">
      <div className="page-header">
        <div>
          <span className="eyebrow">LAZY-LOADED AGENT MODULE</span>
          <h1 className="page-title">
            <ShieldAlert size={26} style={{ verticalAlign: 'middle', marginRight: '10px' }} />
            Agent Operations Panel
          </h1>
        </div>
        {xCache && (
          <div className={`cache-badge ${xCache === 'HIT' ? 'hit' : 'miss'}`}>
            <Radio size={14} />
            <span>Hubs X-Cache: {xCache}</span>
          </div>
        )}
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}

      {loading ? (
        <div className="state-box glass-panel">
          <Loader2 size={28} className="spin" />
          <p>Loading dispatch controls...</p>
        </div>
      ) : (
        <div className="agent-layout">
          <div className="glass-panel agent-col">
            <div className="panel-subhead">
              <Server size={18} />
              <h2>Hub Operational Controls</h2>
            </div>
            <p className="muted-note">
              Toggling a hub updates MongoDB and invalidates the <code>hubs:all</code> node-cache
              key.
            </p>
            <div className="hub-list">
              {hubs.map((hub) => (
                <div key={hub._id} className="hub-row">
                  <div>
                    <strong>{hub.name}</strong>
                    <span className="hub-meta mono">
                      {hub.city} · {hub.pincode}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={`hub-toggle ${hub.isOperational ? 'on' : 'off'}`}
                    onClick={() => handleToggleHub(hub._id)}
                  >
                    {hub.isOperational ? 'Operational' : 'Offline'}
                  </button>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '1.25rem' }}>
              <Parcel3DScene mode="agent" serviceType="express" weightKg={6} height={220} />
            </div>
          </div>

          <div className="glass-panel agent-col">
            <div className="panel-subhead">
              <ArrowRightCircle size={18} />
              <h2>Parcel Status Progression</h2>
            </div>
            <p className="muted-note">
              Strict forward-only state machine: <code>booked → in-transit → out-for-delivery → delivered</code>
            </p>
            <div className="agent-parcel-list">
              {parcels.map((p) => {
                const next = NEXT_STATUS_MAP[p.status];
                return (
                  <div key={p._id} className="agent-parcel-row">
                    <div>
                      <strong className="mono">{p.trackingId}</strong>
                      <span className="hub-meta">
                        To {p.destinationCity} · {p.weightKg}kg · <b>{p.status}</b>
                      </span>
                    </div>
                    {next ? (
                      <button
                        type="button"
                        className="advance-btn"
                        onClick={() => handleAdvanceStatus(p._id, next)}
                      >
                        Move → {next}
                      </button>
                    ) : (
                      <span className="terminal-tag">{p.status}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
