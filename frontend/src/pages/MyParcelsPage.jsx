import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Filter, Loader2, PackagePlus, RefreshCw } from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;

    const fetchMyParcels = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await apiClient.get('/parcels/my', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (active) {
          setParcels(res.data.parcels || []);
        }
      } catch (err) {
        if (!active) return;
        if (err.response?.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError('Unable to load your parcels. Please try again.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchMyParcels();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (trackingId) => {
    setActionError('');
    const target = parcels.find((p) => p.trackingId === trackingId);
    if (!target) return;

    try {
      const res = await apiClient.patch(
        `/parcels/${target._id}/cancel`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const updatedParcel = res.data.parcel;
      setParcels((prev) => prev.map((p) => (p._id === updatedParcel._id ? updatedParcel : p)));
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(err.response?.data?.message || 'Unable to cancel parcel.');
    }
  };

  // Client-side filter derived during render without an extra API request
  const filteredParcels =
    statusFilter === 'All' ? parcels : parcels.filter((p) => p.status === statusFilter);

  return (
    <section className="page-shell">
      <div className="page-header">
        <div>
          <span className="eyebrow">SHIPMENT TRACKER</span>
          <h1 className="page-title">My Parcels</h1>
        </div>

        <div className="toolbar-controls">
          <div className="filter-box">
            <Filter size={15} />
            <label htmlFor="statusFilter" className="sr-only">
              Filter by status
            </label>
            <select
              id="statusFilter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'All' ? 'All Statuses' : opt}
                </option>
              ))}
            </select>
          </div>

          <Link to="/book" className="primary-btn compact">
            <PackagePlus size={16} />
            <span>Book Parcel</span>
          </Link>
        </div>
      </div>

      {actionError && <div className="alert alert-error">{actionError}</div>}

      {loading && (
        <div className="state-box glass-panel">
          <Loader2 size={28} className="spin" />
          <p>Loading your shipments from SwiftParcel...</p>
        </div>
      )}

      {!loading && error && (
        <div className="state-box glass-panel error-state">
          <p>{error}</p>
          <button
            type="button"
            className="demo-chip"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={14} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="state-box glass-panel">
          <p>
            {parcels.length === 0
              ? 'No parcels booked yet. Create your first shipment!'
              : `No parcels match the "${statusFilter}" filter.`}
          </p>
        </div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className="parcels-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              originHubName={
                parcel.originHubId?.name
                  ? `${parcel.originHubId.name} (${parcel.originHubId.city})`
                  : undefined
              }
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
