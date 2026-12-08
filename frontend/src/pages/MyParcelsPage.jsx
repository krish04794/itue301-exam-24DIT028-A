import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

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
  const [error, setError] = useState(false);
  const [actionError, setActionError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    const fetchMyParcels = async () => {
      setLoading(true);
      setError(false);

      try {
        const res = await fetch(`${API_URL}/parcels/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }

        if (!res.ok) {
          throw new Error('Failed to fetch parcels');
        }

        const data = await res.json();
        setParcels(Array.isArray(data.data) ? data.data : []);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchMyParcels();
  }, [token, logout, navigate]);

  const handleCancel = async (trackingId) => {
    setActionError('');
    try {
      const res = await fetch(`${API_URL}/parcels/${trackingId}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Unable to cancel parcel.');
      }

      const updatedParcel = data.data;
      setParcels((prev) =>
        prev.map((p) => (p.trackingId === updatedParcel.trackingId ? updatedParcel : p))
      );
    } catch (err) {
      setActionError(err.message || 'Failed to cancel parcel.');
    }
  };

  // Client-side filter & KPI counts derived at render time without new API calls
  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  const bookedCount = parcels.filter((p) => p.status === 'booked').length;
  const activeTransitCount = parcels.filter(
    (p) => p.status === 'in-transit' || p.status === 'out-for-delivery'
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Parcels</h1>
          <p className="page-subtitle">
            Track active shipments, filter by delivery stage, or cancel booked parcels.
          </p>
        </div>

        <div className="filter-bar">
          <label htmlFor="statusFilter">Status:</label>
          <select
            id="statusFilter"
            className="form-control"
            style={{ width: 'auto', border: 'none', background: 'var(--surface-subtle)' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!loading && !error && (
        <div className="kpi-strip">
          <div className="kpi-card">
            <div className="kpi-label">Total Shipments</div>
            <div className="kpi-value">{parcels.length}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Booked</div>
            <div className="kpi-value" style={{ color: '#1d4ed8' }}>
              {bookedCount}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">In Transit</div>
            <div className="kpi-value" style={{ color: '#c2410c' }}>
              {activeTransitCount}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Delivered</div>
            <div className="kpi-value" style={{ color: '#15803d' }}>
              {deliveredCount}
            </div>
          </div>
        </div>
      )}

      {actionError && <div className="alert alert-error">{actionError}</div>}

      {loading ? (
        <div className="loading-box">Loading your parcels…</div>
      ) : error ? (
        <div className="alert alert-error">
          Unable to load your parcels. Please try again.
        </div>
      ) : filteredParcels.length === 0 ? (
        <div className="empty-box">
          No parcels found{statusFilter !== 'All' ? ` with status "${statusFilter}"` : ''}.
        </div>
      ) : (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id || parcel.trackingId}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}
