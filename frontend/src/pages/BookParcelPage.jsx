import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PackageCheck, Truck, Zap, Radio, AlertCircle } from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import Parcel3DScene from '../components/Parcel3DScene';

export default function BookParcelPage() {
  const { token, logout } = useAuth();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [cacheHeader, setCacheHeader] = useState('');

  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('2');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    let active = true;
    const loadHubs = async () => {
      setHubsLoading(true);
      try {
        const res = await apiClient.get('/hubs');
        if (!active) return;
        const list = res.data.hubs || [];
        setHubs(list);
        setCacheHeader(res.headers['x-cache'] || 'MISS');
        const firstOperational = list.find((h) => h.isOperational);
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        }
      } catch {
        if (active) setError('Could not load origin hubs.');
      } finally {
        if (active) setHubsLoading(false);
      }
    };
    loadHubs();
    return () => {
      active = false;
    };
  }, []);

  // Derived during render from state values (not stored in a separate useState)
  const numericWeight = parseFloat(weightKg);
  const validWeight = !Number.isNaN(numericWeight) && numericWeight > 0 ? numericWeight : 0;
  const estimatedCharge =
    validWeight > 0
      ? Math.round((50 + 20 * validWeight) * (serviceType === 'express' ? 1.5 : 1))
      : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedParcel(null);
    setSubmitting(true);

    try {
      const res = await apiClient.post(
        '/parcels',
        {
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setBookedParcel(res.data.parcel);
      setDestinationCity('');
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        return;
      }
      setError(err.response?.data?.message || 'Booking failed. Please verify parcel details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-shell">
      <div className="page-header">
        <div>
          <span className="eyebrow">DISPATCH BOOKING</span>
          <h1 className="page-title">Book a New Parcel</h1>
        </div>
        {cacheHeader && (
          <div className={`cache-badge ${cacheHeader === 'HIT' ? 'hit' : 'miss'}`}>
            <Radio size={14} />
            <span>Hubs API X-Cache: {cacheHeader}</span>
          </div>
        )}
      </div>

      <div className="book-grid">
        <div className="glass-panel form-panel">
          {error && (
            <div className="alert alert-error">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {bookedParcel && (
            <div className="booking-success-card">
              <div className="success-head">
                <PackageCheck size={22} />
                <div>
                  <h3>Parcel Dispatched!</h3>
                  <p>SMS notification queued asynchronously via EventEmitter.</p>
                </div>
              </div>
              <div className="tracking-reveal">
                <span>Tracking ID</span>
                <strong className="mono">{bookedParcel.trackingId}</strong>
                <span>Confirmed Charge: ₹{bookedParcel.charge}</span>
              </div>
              <Link to="/my-parcels" className="secondary-link">
                View in My Parcels →
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} className="booking-form">
            <div className="field-group">
              <label htmlFor="originHub">Origin Dispatch Hub</label>
              <select
                id="originHub"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                required
                disabled={hubsLoading}
              >
                <option value="" disabled>
                  {hubsLoading ? 'Loading hubs...' : 'Select an origin hub'}
                </option>
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} — {hub.city} ({hub.pincode}){' '}
                    {!hub.isOperational ? '[NON-OPERATIONAL]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="destinationCity">Destination City</label>
              <input
                id="destinationCity"
                type="text"
                required
                placeholder="e.g. Mumbai, Bengaluru, Jaipur"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
              />
            </div>

            <div className="form-row-2">
              <div className="field-group">
                <label htmlFor="weightKg">Weight (kg) · 0.1 – 30</label>
                <input
                  id="weightKg"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="30"
                  required
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label>Service Tier</label>
                <div className="tier-toggle">
                  <button
                    type="button"
                    className={`tier-btn ${serviceType === 'standard' ? 'active' : ''}`}
                    onClick={() => setServiceType('standard')}
                  >
                    <Truck size={15} />
                    <span>Standard</span>
                  </button>
                  <button
                    type="button"
                    className={`tier-btn express ${serviceType === 'express' ? 'active' : ''}`}
                    onClick={() => setServiceType('express')}
                  >
                    <Zap size={15} />
                    <span>Express (1.5×)</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="estimate-banner">
              <div>
                <span className="estimate-formula mono">
                  ₹50 + ₹20 × {validWeight || 0}kg {serviceType === 'express' ? '× 1.5' : ''}
                </span>
                <p className="estimate-label">Estimated charge: ₹{estimatedCharge}</p>
              </div>
              <span className="estimate-big mono">₹{estimatedCharge}</span>
            </div>

            <button type="submit" className="primary-btn" disabled={submitting || hubsLoading}>
              {submitting ? 'Booking Parcel...' : 'Confirm & Generate Tracking ID'}
            </button>
          </form>
        </div>

        <div className="glass-panel preview-panel">
          <div className="preview-header">
            <span className="eyebrow">LIVE 3D CARGO MODEL</span>
            <span className={`tier-pill ${serviceType}`}>{serviceType.toUpperCase()}</span>
          </div>

          <Parcel3DScene
            mode="preview"
            serviceType={serviceType}
            weightKg={validWeight || 2}
            height={320}
          />

          <div className="preview-specs">
            <div className="spec-item">
              <span>Volume Weight</span>
              <strong className="mono">{validWeight || 0} kg</strong>
            </div>
            <div className="spec-item">
              <span>Tariff Rate</span>
              <strong className="mono">{serviceType === 'express' ? '1.5× Priority' : '1.0× Base'}</strong>
            </div>
            <div className="spec-item">
              <span>Destination</span>
              <strong>{destinationCity || 'Pending input'}</strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
