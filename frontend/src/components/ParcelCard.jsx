import React, { useState } from 'react';
import { MapPin, Scale, Zap, XCircle, IndianRupee } from 'lucide-react';

const STATUS_STYLE_MAP = {
  booked: {
    label: 'booked',
    bg: 'rgba(59, 130, 246, 0.16)',
    border: 'rgba(59, 130, 246, 0.45)',
    color: '#60A5FA',
    dot: '#3B82F6',
  },
  'in-transit': {
    label: 'in-transit',
    bg: 'rgba(249, 115, 22, 0.16)',
    border: 'rgba(249, 115, 22, 0.45)',
    color: '#FB923C',
    dot: '#F97316',
  },
  'out-for-delivery': {
    label: 'out-for-delivery',
    bg: 'rgba(168, 85, 247, 0.16)',
    border: 'rgba(168, 85, 247, 0.45)',
    color: '#C084FC',
    dot: '#A855F7',
  },
  delivered: {
    label: 'delivered',
    bg: 'rgba(34, 197, 94, 0.16)',
    border: 'rgba(34, 197, 94, 0.45)',
    color: '#4ADE80',
    dot: '#22C55E',
  },
  cancelled: {
    label: 'cancelled',
    bg: 'rgba(148, 163, 184, 0.16)',
    border: 'rgba(148, 163, 184, 0.4)',
    color: '#94A3B8',
    dot: '#64748B',
  },
};

/**
 * Presentational ParcelCard component.
 * Accepts trackingId, destinationCity, weightKg, serviceType, status, charge, and onCancel.
 */
export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  originHubName,
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const badgeStyle = STATUS_STYLE_MAP[status] || STATUS_STYLE_MAP.booked;

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 7, ry: x * 7 });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <article
      className="parcel-card"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
    >
      <div className="parcel-card-top">
        <div>
          <span className="mono-label">TRACKING ID</span>
          <h3 className="tracking-code">{trackingId}</h3>
        </div>

        <div className="badge-cluster">
          {serviceType === 'express' && (
            <span className="express-tag">
              <Zap size={12} />
              EXPRESS
            </span>
          )}
          <span
            className="status-pill"
            style={{
              backgroundColor: badgeStyle.bg,
              borderColor: badgeStyle.border,
              color: badgeStyle.color,
            }}
          >
            <span className="status-dot" style={{ backgroundColor: badgeStyle.dot }} />
            {badgeStyle.label}
          </span>
        </div>
      </div>

      <div className="parcel-metrics">
        <div className="metric-item">
          <MapPin size={15} className="metric-icon" />
          <div>
            <span className="metric-label">Destination</span>
            <span className="metric-val">{destinationCity}</span>
            {originHubName && <span className="metric-sub">From {originHubName}</span>}
          </div>
        </div>

        <div className="metric-item">
          <Scale size={15} className="metric-icon" />
          <div>
            <span className="metric-label">Weight / Tier</span>
            <span className="metric-val mono">
              {weightKg} kg · {serviceType}
            </span>
          </div>
        </div>

        <div className="metric-item">
          <IndianRupee size={15} className="metric-icon" />
          <div>
            <span className="metric-label">Total Charge</span>
            <span className="metric-val mono price">₹{charge}</span>
          </div>
        </div>
      </div>

      {status === 'booked' && (
        <div className="parcel-card-footer">
          <button
            type="button"
            className="cancel-btn"
            onClick={() => onCancel && onCancel(trackingId)}
          >
            <XCircle size={15} />
            <span>Cancel</span>
          </button>
        </div>
      )}
    </article>
  );
}
